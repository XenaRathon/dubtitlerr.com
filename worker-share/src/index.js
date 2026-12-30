/* global Response, URL, TextDecoder, TextEncoder, crypto */
// Intake for shared subtitles: it stores and reports, and checks nothing. A job
// elsewhere reads the queue with SUBMIT_JOB_KEY and does the checks.

const SITE_ORIGINS = ["https://dubtitlerr.com", "https://www.dubtitlerr.com"];

const MAX_SUBMISSION_BYTES = 1024 * 1024;
const MAX_SMALL_BYTES = 16 * 1024;
const MAX_RESULT_BYTES = 64 * 1024;

const HOUR = 3600;
const DAY = 24 * HOUR;
const PER_IP_HOUR = 60;
const PER_IP_DAY = 200;
const ALL_PER_DAY = 1000;
const TAKEDOWNS_PER_IP_HOUR = 5;
const TAKEDOWNS_PER_IP_DAY = 20;
const TAKEDOWNS_PER_DAY = 100;
// A free D1 database holds 500 MB. These leave room for takedowns, indexes and
// the rows whose text is gone.
const MAX_STORED_BYTES = 200 * 1024 * 1024;
const MAX_OPEN_SUBMISSIONS = 1000;
const MAX_OPEN_TAKEDOWNS = 1000;
const REFUSED_KEEP = DAY;
const REFUSED_ROW_KEEP = 90 * DAY;
const CONTACT_KEEP = 90 * DAY;
const PAGE = 50;

const KINDS = ["lines", "review", "glossary"];
// Where a page of a list ended: received_at, then id.
const CURSOR = /^(\d{1,12})\.([\w-]{1,64})$/;
const ID = /^[0-9a-f]{48}$/;
const PR_URL = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/;

const now = () => Math.floor(Date.now() / 1000);

function reply(status, data, headers = {}) {
  const all = { "Cache-Control": "no-store", ...headers };
  if (data === undefined) return new Response(null, { status, headers: all });
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...all, "Content-Type": "application/json" },
  });
}

const fail = (status, error, headers) => reply(status, { error }, headers);

const full = (headers) =>
  fail(507, "Intake is full", { ...headers, "Retry-After": String(HOUR) });

// Whether this network is over its own limits. Asked before anything that reads
// every row, since a refused request can be repeated all day.
async function overNetworkLimit(env, table, ipHash, at, perHour, perDay) {
  const { over } = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM ${table} WHERE ip_hash = ? AND received_at > ?) >= ?
         OR (SELECT COUNT(*) FROM ${table} WHERE ip_hash = ? AND received_at > ?) >= ?
         AS over`,
  )
    .bind(ipHash, at - HOUR, perHour, ipHash, at - DAY, perDay)
    .first();
  return Boolean(over);
}

const methodNotAllowed = (allow) =>
  fail(405, "Method not allowed", { Allow: allow });

const hex = (buffer) =>
  [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

const encode = (text) => new TextEncoder().encode(text);

const sha256 = async (bytes) =>
  hex(await crypto.subtle.digest("SHA-256", bytes));

const randomId = () => hex(crypto.getRandomValues(new Uint8Array(24)));

// What the per-address limits count: an IPv4 address, or an IPv6 /64, since one
// network can use any address in its /64.
function networkOf(request) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (!ip.includes(":")) return ip;
  const hexOnly = ip.replace(
    /(\d+)\.(\d+)\.(\d+)\.(\d+)$/,
    (_, a, b, c, d) =>
      `${((a << 8) | +b).toString(16)}:${((c << 8) | +d).toString(16)}`,
  );
  const [head, tail] = hexOnly
    .split("::")
    .map((part) =>
      part ? part.split(":").map((group) => parseInt(group, 16)) : [],
    );
  const groups = tail
    ? [...head, ...Array(8 - head.length - tail.length).fill(0), ...tail]
    : head;
  const [a, b, c, d, e, f, g, h] = groups;
  if ((a | b | c | d | e) === 0 && f === 0xffff) {
    return [g >> 8, g & 255, h >> 8, h & 255].join(".");
  }
  return `${[a, b, c, d].map((group) => group.toString(16)).join(":")}::/64`;
}

async function hashNetwork(request, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", key, encode(networkOf(request))));
}

// The exact text sent and its bytes, or why not. Stops reading at the cap.
async function readText(request, maxBytes) {
  const tooLarge = { status: 413, error: "Payload too large" };
  if (Number(request.headers.get("content-length")) > maxBytes) return tooLarge;
  const chunks = [];
  let total = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return tooLarge;
      }
      chunks.push(value);
    }
  }
  // Allocated once, at the size that arrived and not at the cap.
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    return { text: decoder.decode(bytes), bytes };
  } catch {
    return { status: 400, error: "Body is not UTF-8" };
  }
}

async function readJson(request, maxBytes) {
  const read = await readText(request, maxBytes);
  if (read.error) return read;
  try {
    const data = JSON.parse(read.text);
    if (data && typeof data === "object" && !Array.isArray(data))
      return { data };
  } catch {
    // Reported below.
  }
  return { status: 400, error: "Invalid JSON" };
}

const isJson = (request) =>
  (request.headers.get("content-type") || "")
    .split(";", 1)[0]
    .trim()
    .toLowerCase() === "application/json";

// The checks both public POST routes share. Returns a refusal or nothing.
async function refusePost(request, env, scope, headers) {
  if (env.PAUSED !== "false") return fail(503, "Paused", headers);
  if (!isJson(request)) return fail(415, "Unsupported Media Type", headers);
  if (!env.SUBMIT_IP_SALT || !env.DB || !env.BURST_LIMITER) {
    console.error(
      "Intake is not configured: salt, database or burst limiter missing",
    );
    return fail(503, "Service unavailable", headers);
  }
  const burst = await env.BURST_LIMITER.limit({
    key: `${scope}:${networkOf(request)}`,
  });
  if (burst?.success !== true) {
    return fail(429, "Too many requests", { ...headers, "Retry-After": "60" });
  }
}

async function postSubmission(request, env, url) {
  const refused = await refusePost(request, env, "submit");
  if (refused) return refused;
  const { text, bytes, status, error } = await readText(
    request,
    MAX_SUBMISSION_BYTES,
  );
  if (error) return fail(status, error);
  // Only the outermost characters are looked at; parsing is the job's work.
  const trimmed = text.replace(/^\ufeff/, "").trim();
  if (
    !trimmed.startsWith("{") ||
    !trimmed.endsWith("}") ||
    text.includes("\u0000")
  ) {
    return fail(400, "Body is not a JSON object");
  }

  const ipHash = await hashNetwork(request, env.SUBMIT_IP_SALT);
  const bodyHash = await sha256(bytes);
  const size = bytes.byteLength;
  const at = now();
  // One statement, so parallel requests cannot all pass the same count.
  const inserted = await env.DB.prepare(
    `INSERT INTO submissions
       (id, received_at, updated_at, ip_hash, body_sha256, body, body_bytes)
     SELECT ?, ?, ?, ?, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM submissions WHERE ip_hash = ? AND received_at > ?) < ?
       AND (SELECT COUNT(*) FROM submissions WHERE ip_hash = ? AND received_at > ?) < ?
       AND (SELECT COUNT(*) FROM submissions WHERE received_at > ?) < ?
       AND (SELECT COUNT(*) FROM submissions
            WHERE state IN ('queued', 'waiting_second_install')) < ?
       AND (SELECT COALESCE(SUM(body_bytes), 0) FROM submissions
            WHERE body_bytes > 0) <= ?
     ON CONFLICT DO NOTHING
     RETURNING id`,
  )
    .bind(
      randomId(),
      at,
      at,
      ipHash,
      bodyHash,
      text,
      size,
      ipHash,
      at - HOUR,
      PER_IP_HOUR,
      ipHash,
      at - DAY,
      PER_IP_DAY,
      at - DAY,
      ALL_PER_DAY,
      MAX_OPEN_SUBMISSIONS,
      MAX_STORED_BYTES - size,
    )
    .first();
  const row =
    inserted ??
    (await env.DB.prepare(
      `SELECT id FROM submissions WHERE ip_hash = ? AND body_sha256 = ?
       AND state IN ('queued', 'waiting_second_install')`,
    )
      .bind(ipHash, bodyHash)
      .first());
  if (!row) {
    const tooMany = () =>
      fail(429, "Too many requests", { "Retry-After": String(HOUR) });
    if (
      await overNetworkLimit(
        env,
        "submissions",
        ipHash,
        at,
        PER_IP_HOUR,
        PER_IP_DAY,
      )
    ) {
      return tooMany();
    }
    // Refused either way; this only picks which refusal to report.
    const { is_full: isFull } = await env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM submissions
               WHERE state IN ('queued', 'waiting_second_install')) >= ?
           OR (SELECT COALESCE(SUM(body_bytes), 0) FROM submissions
               WHERE body_bytes > 0) > ? AS is_full`,
    )
      .bind(MAX_OPEN_SUBMISSIONS, MAX_STORED_BYTES - size)
      .first();
    return isFull ? full() : tooMany();
  }
  return reply(202, {
    id: row.id,
    status_url: `${url.origin}/v1/submissions/${row.id}`,
  });
}

async function getSubmission(env, id) {
  const row = await env.DB.prepare(
    "SELECT state, reasons, pr_url FROM submissions WHERE id = ?",
  )
    .bind(id)
    .first();
  if (!row) return fail(404, "Not found");
  const data = { id, status: row.state };
  if (row.state === "refused") data.reasons = JSON.parse(row.reasons);
  if (row.state === "published") data.pr_url = row.pr_url;
  return reply(200, data);
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": SITE_ORIGINS.includes(origin)
      ? origin
      : SITE_ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

// A browser must come from the site. Without an Origin it is not a browser form,
// and anyone may ask for a takedown.
async function postTakedown(request, env) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);
  if (origin !== null && !SITE_ORIGINS.includes(origin)) {
    return fail(403, "Forbidden", headers);
  }
  if (request.method === "OPTIONS") return reply(204, undefined, headers);
  const refused = await refusePost(request, env, "takedown", headers);
  if (refused) return refused;
  const { data, status, error } = await readJson(request, MAX_SMALL_BYTES);
  if (error) return fail(status, error, headers);
  const fields = ["show", "episode", "reason", "contact"].map((name) =>
    typeof data[name] === "string" ? data[name].trim() : "",
  );
  if (fields.some((value) => !value)) {
    return fail(400, "show, episode, reason and contact are required", headers);
  }

  const ipHash = await hashNetwork(request, env.SUBMIT_IP_SALT);
  const requestHash = await sha256(encode(JSON.stringify(fields)));
  const at = now();
  const inserted = await env.DB.prepare(
    `INSERT INTO takedowns
       (id, received_at, updated_at, ip_hash, request_sha256, show, episode, reason, contact)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM takedowns WHERE ip_hash = ? AND received_at > ?) < ?
       AND (SELECT COUNT(*) FROM takedowns WHERE ip_hash = ? AND received_at > ?) < ?
       AND (SELECT COUNT(*) FROM takedowns WHERE received_at > ?) < ?
       AND (SELECT COUNT(*) FROM takedowns WHERE state <> 'closed') < ?
     ON CONFLICT DO NOTHING
     RETURNING id`,
  )
    .bind(
      randomId(),
      at,
      at,
      ipHash,
      requestHash,
      ...fields,
      ipHash,
      at - HOUR,
      TAKEDOWNS_PER_IP_HOUR,
      ipHash,
      at - DAY,
      TAKEDOWNS_PER_IP_DAY,
      at - DAY,
      TAKEDOWNS_PER_DAY,
      MAX_OPEN_TAKEDOWNS,
    )
    .first();
  if (!inserted) {
    const same = await env.DB.prepare(
      "SELECT id FROM takedowns WHERE ip_hash = ? AND request_sha256 = ? AND state <> 'closed'",
    )
      .bind(ipHash, requestHash)
      .first();
    if (!same) {
      const tooMany = () =>
        fail(429, "Too many requests", {
          ...headers,
          "Retry-After": String(HOUR),
        });
      if (
        await overNetworkLimit(
          env,
          "takedowns",
          ipHash,
          at,
          TAKEDOWNS_PER_IP_HOUR,
          TAKEDOWNS_PER_IP_DAY,
        )
      ) {
        return tooMany();
      }
      const { n } = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM takedowns WHERE state <> 'closed'",
      ).first();
      if (n >= MAX_OPEN_TAKEDOWNS) return full(headers);
      return tooMany();
    }
  }
  return reply(202, { ok: true }, headers);
}

// Compares digests, so the time taken says nothing about the key.
async function hasJobKey(request, key) {
  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  const [a, b] = await Promise.all([
    sha256(encode(header.slice("Bearer ".length))),
    sha256(encode(key)),
  ]);
  let difference = 0;
  for (let i = 0; i < a.length; i += 1)
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

async function nextSubmission(env) {
  const row = await env.DB.prepare(
    `SELECT id, received_at, ip_hash, kind FROM submissions
     WHERE state = 'queued' AND body IS NOT NULL
     ORDER BY received_at, rowid LIMIT 1`,
  ).first();
  return row ? reply(200, row) : reply(204);
}

// Ids only: the bodies are read one at a time. A takedown walks this to the end,
// deleting as it goes, so the cursor is a place and not a count.
async function listStored(env, url) {
  const after = url.searchParams.get("after");
  const [, time, id] =
    after === null ? [null, -1, ""] : CURSOR.exec(after) || [];
  if (id === undefined) return fail(400, "Invalid cursor");
  const { results } = await env.DB.prepare(
    `SELECT id, received_at FROM submissions
     WHERE body_bytes > 0 AND (received_at, id) > (?, ?)
     ORDER BY received_at, id LIMIT ?`,
  )
    .bind(Number(time), id, PAGE + 1)
    .all();
  const submissions = results.slice(0, PAGE);
  if (results.length <= PAGE) return reply(200, { submissions, more: false });
  const last = submissions.at(-1);
  return reply(200, {
    submissions,
    more: true,
    next: `${last.received_at}.${last.id}`,
  });
}

async function getBody(env, id) {
  const row = await env.DB.prepare("SELECT body FROM submissions WHERE id = ?")
    .bind(id)
    .first();
  if (!row || row.body === null) return fail(404, "Not found");
  return new Response(row.body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": "application/octet-stream",
    },
  });
}

async function clearBody(env, id) {
  const { meta } = await env.DB.prepare(
    `UPDATE submissions SET
       body = NULL,
       body_bytes = 0,
       reasons = CASE WHEN state IN ('queued', 'waiting_second_install')
                 THEN '["removed"]' ELSE reasons END,
       state = CASE WHEN state IN ('queued', 'waiting_second_install')
               THEN 'refused' ELSE state END,
       updated_at = ?
     WHERE id = ?`,
  )
    .bind(now(), id)
    .run();
  return meta.changes ? reply(200, { ok: true }) : fail(404, "Not found");
}

// The stored form of a result, or nothing when it is malformed.
function parseResult({ state, reasons, pr_url: prUrl, kind = null }) {
  if (kind !== null && !KINDS.includes(kind)) return;
  const base = { state, kind, reasons: null, prUrl: null };
  if (state === "waiting_second_install") return base;
  if (state === "published") {
    return typeof prUrl === "string" && PR_URL.test(prUrl)
      ? { ...base, prUrl }
      : undefined;
  }
  if (
    state === "refused" &&
    Array.isArray(reasons) &&
    reasons.length > 0 &&
    reasons.every((reason) => typeof reason === "string" && reason)
  ) {
    return { ...base, reasons: JSON.stringify(reasons) };
  }
}

async function postResult(request, env, id) {
  const { data, status, error } = await readJson(request, MAX_RESULT_BYTES);
  if (error) return fail(status, error);
  const result = parseResult(data);
  if (!result) return fail(400, "Invalid result");
  const { state, kind, reasons, prUrl } = result;
  const { meta } = await env.DB.prepare(
    `UPDATE submissions
     SET state = ?, reasons = ?, pr_url = ?, kind = COALESCE(?, kind), updated_at = ?
     WHERE id = ? AND (state = 'queued'
       OR (state = 'waiting_second_install' AND ? IN ('published', 'refused')))`,
  )
    .bind(state, reasons, prUrl, kind, now(), id, state)
    .run();
  if (meta.changes) return reply(200, { ok: true });
  const row = await env.DB.prepare(
    "SELECT state, reasons, pr_url, kind FROM submissions WHERE id = ?",
  )
    .bind(id)
    .first();
  if (!row) return fail(404, "Not found");
  const repeat =
    row.state === state &&
    row.reasons === reasons &&
    row.pr_url === prUrl &&
    (kind === null || row.kind === kind);
  return repeat ? reply(200, { ok: true }) : fail(409, `Already ${row.state}`);
}

async function listTakedowns(env, url) {
  const state = url.searchParams.get("state") || "open";
  const after = url.searchParams.get("after");
  const [, time, id] =
    after === null ? [null, -1, ""] : CURSOR.exec(after) || [];
  if (id === undefined) return fail(400, "Invalid cursor");
  const { results } = await env.DB.prepare(
    `SELECT id, received_at, show, episode, reason, contact, state FROM takedowns
     WHERE state = ? AND (received_at, id) > (?, ?)
     ORDER BY received_at, id LIMIT ?`,
  )
    .bind(state, Number(time), id, PAGE + 1)
    .all();
  const takedowns = results.slice(0, PAGE);
  if (results.length <= PAGE) return reply(200, { takedowns, more: false });
  const last = takedowns.at(-1);
  return reply(200, {
    takedowns,
    more: true,
    next: `${last.received_at}.${last.id}`,
  });
}

async function markTakedown(request, env, id) {
  const { data, status, error } = await readJson(request, MAX_SMALL_BYTES);
  if (error) return fail(status, error);
  const { state } = data;
  if (state !== "notified" && state !== "closed")
    return fail(400, "Invalid state");
  // A repeat matches no row here, so it does not restart the retention clock.
  const { meta } = await env.DB.prepare(
    `UPDATE takedowns SET state = ?, updated_at = ?
     WHERE id = ? AND state <> ? AND state <> 'closed'`,
  )
    .bind(state, now(), id, state)
    .run();
  if (meta.changes) return reply(200, { ok: true });
  const row = await env.DB.prepare("SELECT state FROM takedowns WHERE id = ?")
    .bind(id)
    .first();
  if (!row) return fail(404, "Not found");
  return row.state === state
    ? reply(200, { ok: true })
    : fail(409, `Already ${row.state}`);
}

async function queue(request, env, url) {
  if (!env.SUBMIT_JOB_KEY || !env.DB) {
    console.error("Queue is not configured: job key or database missing");
    return fail(503, "Service unavailable");
  }
  if (!(await hasJobKey(request, env.SUBMIT_JOB_KEY)))
    return fail(401, "Unauthorized");

  const path = url.pathname.slice("/v1/queue/".length);
  const { method } = request;
  const paused = env.PAUSED !== "false";

  if (path === "takedowns") {
    return method === "GET" ? listTakedowns(env, url) : methodNotAllowed("GET");
  }
  if (path === "next") {
    if (method !== "GET") return methodNotAllowed("GET");
    return paused ? fail(503, "Paused") : nextSubmission(env);
  }
  if (path === "stored") {
    if (method !== "GET") return methodNotAllowed("GET");
    return paused ? fail(503, "Paused") : listStored(env, url);
  }
  const [first, second, ...rest] = path.split("/");
  if (rest.length) return fail(404, "Not found");
  if (first === "takedowns") {
    return method === "POST"
      ? markTakedown(request, env, second)
      : methodNotAllowed("POST");
  }
  if (ID.test(first) && second === "body") {
    if (method === "DELETE") return clearBody(env, first);
    if (method !== "GET") return methodNotAllowed("GET, DELETE");
    return paused ? fail(503, "Paused") : getBody(env, first);
  }
  if (ID.test(first) && second === "result") {
    return method === "POST"
      ? postResult(request, env, first)
      : methodNotAllowed("POST");
  }
  return fail(404, "Not found");
}

async function route(request, env) {
  const url = new URL(request.url);
  const { pathname } = url;
  const { method } = request;
  if (pathname === "/v1/submissions") {
    return method === "POST"
      ? postSubmission(request, env, url)
      : methodNotAllowed("POST");
  }
  if (pathname === "/v1/takedown") {
    return method === "POST" || method === "OPTIONS"
      ? postTakedown(request, env)
      : methodNotAllowed("POST, OPTIONS");
  }
  if (pathname.startsWith("/v1/submissions/")) {
    const id = pathname.slice("/v1/submissions/".length);
    if (!ID.test(id)) return fail(404, "Not found");
    return method === "GET" ? getSubmission(env, id) : methodNotAllowed("GET");
  }
  if (pathname.startsWith("/v1/queue/")) return queue(request, env, url);
  return fail(404, "Not found");
}

export default {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (err) {
      // The name only: a message can carry what the request held.
      console.error("Request failed:", err?.name);
      const origin = request.headers.get("origin");
      const headers =
        new URL(request.url).pathname === "/v1/takedown"
          ? corsHeaders(origin)
          : {};
      return fail(503, "Service unavailable", headers);
    }
  },

  // Daily: forget what was only kept for a while.
  async scheduled(_event, env) {
    const at = now();
    await env.DB.prepare(
      `UPDATE submissions SET body = NULL, body_bytes = 0
       WHERE state = 'refused' AND updated_at < ? AND body IS NOT NULL`,
    )
      .bind(at - REFUSED_KEEP)
      .run();
    await env.DB.prepare(
      "DELETE FROM submissions WHERE state = 'refused' AND updated_at < ?",
    )
      .bind(at - REFUSED_ROW_KEEP)
      .run();
    // The address hash is only for the limits and resends, which are over.
    await env.DB.prepare(
      `UPDATE submissions SET ip_hash = NULL
       WHERE state IN ('published', 'refused') AND updated_at < ?
         AND ip_hash IS NOT NULL`,
    )
      .bind(at - DAY)
      .run();
    // The request hash covers the contact, so it goes too.
    await env.DB.prepare(
      `UPDATE takedowns SET contact = NULL, ip_hash = NULL, request_sha256 = ''
       WHERE state = 'closed' AND updated_at < ? AND contact IS NOT NULL`,
    )
      .bind(at - CONTACT_KEEP)
      .run();
  },
};
