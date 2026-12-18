/* global Response, URL, TextDecoder, fetch */
const REPO_MAP = {
  subtitles: "XenaRathon/DubTitlerr-subtitles",
  app: "xenarathon/dubtitlerr",
  site: "XenaRathon/dubtitlerr.com",
};

const ALLOWED_ORIGINS = [
  "https://dubtitlerr.com",
  "https://www.dubtitlerr.com",
];

const REPORT_PATH = "/report";
const MAX_BODY_BYTES = 16 * 1024;
const MAX_TITLE_CHARS = 200;
const MAX_BODY_CHARS = 4000;
const MAX_FIELD_CHARS = 200;
const RATE_LIMIT_KEY_PREFIX = "report:";
const USER_AGENT = "dubtitlerr-feedback-worker";

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : "https://dubtitlerr.com";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function jsonResponse(data, status, headers, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

function cleanText(value, maxChars) {
  return String(value ?? "")
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, maxChars);
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function neutralizeMentions(text) {
  // A zero-width space after @ stops GitHub linkifying or pinging the handle.
  return text.replace(/@/g, "@\u200b");
}

function escapeMarkdown(text) {
  return text.replace(/([\\`*_[\]{}#~|>])/g, "\\$1");
}

function sanitizeBody(value, maxChars) {
  return escapeMarkdown(
    neutralizeMentions(escapeHtml(cleanText(value, maxChars))),
  );
}

function sanitizeTitle(value) {
  const cleaned = cleanText(value, MAX_TITLE_CHARS)
    .replace(/\s+/g, " ")
    .replace(/<[^>]*>/g, "");
  return neutralizeMentions(cleaned);
}

function sanitizeField(value, maxChars = MAX_FIELD_CHARS) {
  const cleaned = cleanText(value, maxChars).replace(/\s+/g, " ");
  return cleaned ? sanitizeBody(cleaned, maxChars) : "";
}

function sanitizeTags(value) {
  if (!Array.isArray(value)) return [];
  return value.map((tag) => sanitizeField(tag, 80)).filter(Boolean);
}

async function readBodyWithLimit(request, maxBytes) {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { tooLarge: true };
    }
  }

  if (!request.body) return { text: "" };

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // The request is already over the limit; cancellation is best effort.
        }
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // The lock may already be released after cancellation.
    }
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(bytes) };
}

async function checkRateLimit(request, env) {
  if (env.RATE_LIMIT_DISABLED === true || env.RATE_LIMIT_DISABLED === "true") {
    console.warn(
      "RATE_LIMIT_DISABLED=true; skipping per-IP rate limiter (ensure a WAF rule or another guard is in place)",
    );
    return { allowed: true };
  }
  if (!env.RATE_LIMITER || typeof env.RATE_LIMITER.limit !== "function") {
    console.error(
      "Rate limiter unavailable: RATE_LIMITER binding is not configured",
    );
    return { allowed: false, unavailable: true };
  }
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  try {
    const result = await env.RATE_LIMITER.limit({
      key: `${RATE_LIMIT_KEY_PREFIX}${ip}`,
    });
    if (!result || result.success !== true) {
      return { allowed: false, unavailable: false };
    }
    return { allowed: true };
  } catch (err) {
    console.error(
      "Rate limiter failed:",
      err instanceof Error ? err.message : String(err),
    );
    return { allowed: false, unavailable: true };
  }
}

async function postIssue(repo, payload, env) {
  return fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": USER_AGENT,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

async function readErrorText(response) {
  try {
    return (await response.text()).slice(0, 500);
  } catch {
    return "";
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    const url = new URL(request.url);

    if (url.pathname !== REPORT_PATH) {
      return jsonResponse({ error: "Not found" }, 404, headers);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405, headers, {
        Allow: "POST, OPTIONS",
      });
    }

    if (!ALLOWED_ORIGINS.includes(origin)) {
      return jsonResponse({ error: "Forbidden" }, 403, headers);
    }

    const contentType = request.headers.get("content-type") || "";
    const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
    if (mediaType !== "application/json") {
      return jsonResponse({ error: "Unsupported Media Type" }, 415, headers);
    }

    const rateLimit = await checkRateLimit(request, env);
    if (!rateLimit.allowed) {
      if (rateLimit.unavailable) {
        return jsonResponse({ error: "Service unavailable" }, 503, headers);
      }
      return jsonResponse({ error: "Too many requests" }, 429, headers, {
        "Retry-After": "60",
      });
    }

    const bodyResult = await readBodyWithLimit(request, MAX_BODY_BYTES);
    if (bodyResult.tooLarge) {
      return jsonResponse({ error: "Payload too large" }, 413, headers);
    }

    let payload;
    try {
      payload = JSON.parse(bodyResult.text);
    } catch {
      return jsonResponse({ error: "Invalid JSON" }, 400, headers);
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonResponse({ error: "Invalid JSON" }, 400, headers);
    }

    if (
      payload.honeypot !== undefined &&
      payload.honeypot !== null &&
      String(payload.honeypot).trim() !== ""
    ) {
      return jsonResponse({ ok: true }, 200, headers);
    }

    const category =
      typeof payload.category === "string" ? payload.category : "";
    const repo = Object.hasOwn(REPO_MAP, category) ? REPO_MAP[category] : null;
    const title = sanitizeTitle(payload.title);
    const bodyText = sanitizeBody(payload.body, MAX_BODY_CHARS);

    if (!repo || !title || !bodyText) {
      return jsonResponse(
        { error: "Missing category, title, or body" },
        400,
        headers,
      );
    }

    const metaLines = [];
    const show = sanitizeField(payload.show);
    if (show) metaLines.push(`**Show:** ${show}`);
    const episode = sanitizeField(payload.episode);
    if (episode) metaLines.push(`**Episode:** ${episode}`);
    const timestamp = sanitizeField(payload.timestamp);
    if (timestamp) metaLines.push(`**Timestamp:** ${timestamp}`);
    const tags = sanitizeTags(payload.tags);
    if (tags.length) metaLines.push(`**Tags:** ${tags.join(", ")}`);
    const environment = sanitizeField(payload.env);
    if (environment) metaLines.push(`**Environment:** ${environment}`);
    const publishContact =
      env.PUBLISH_CONTACT === true || env.PUBLISH_CONTACT === "true";
    if (publishContact) {
      const contact = sanitizeField(payload.contact);
      if (contact) metaLines.push(`**Contact:** ${contact}`);
    }

    const issueBody = [
      metaLines.length ? metaLines.join("\n") + "\n\n---\n" : "",
      bodyText,
      "\n\n---\n*Submitted via dubtitlerr.com feedback form*",
    ].join("");

    const baseIssue = { title, body: issueBody };
    const labeledIssue = { ...baseIssue, labels: ["user-report"] };

    let ghRes;
    try {
      ghRes = await postIssue(repo, labeledIssue, env);
    } catch (err) {
      console.error(
        `GitHub request failed for ${repo}:`,
        err instanceof Error ? err.message : String(err),
      );
      return jsonResponse({ error: "GitHub API error" }, 502, headers);
    }

    if (!ghRes.ok) {
      const errText = await readErrorText(ghRes);
      console.error(
        `GitHub API error (${ghRes.status}) for ${repo}: ${errText}`,
      );
      if (ghRes.status === 422) {
        console.warn(
          `GitHub rejected the issue labels (HTTP 422) for ${repo}; retrying without labels`,
        );
        try {
          ghRes = await postIssue(repo, baseIssue, env);
        } catch (err) {
          console.error(
            `GitHub retry without labels failed for ${repo}:`,
            err instanceof Error ? err.message : String(err),
          );
          return jsonResponse({ error: "GitHub API error" }, 502, headers);
        }
        if (!ghRes.ok) {
          const retryErrText = await readErrorText(ghRes);
          console.error(
            `GitHub API retry without labels failed (${ghRes.status}) for ${repo}: ${retryErrText}`,
          );
          return jsonResponse({ error: "GitHub API error" }, 502, headers);
        }
      } else {
        return jsonResponse({ error: "GitHub API error" }, 502, headers);
      }
    }

    let created;
    try {
      created = await ghRes.json();
    } catch (err) {
      console.error(
        `GitHub response was not JSON for ${repo}:`,
        err instanceof Error ? err.message : String(err),
      );
      return jsonResponse({ error: "GitHub API error" }, 502, headers);
    }

    if (
      !created ||
      typeof created.number !== "number" ||
      typeof created.html_url !== "string"
    ) {
      console.error(`GitHub response missing issue number/url for ${repo}`);
      return jsonResponse({ error: "GitHub API error" }, 502, headers);
    }

    return jsonResponse(
      {
        ok: true,
        repo,
        issue_number: created.number,
        issue_url: created.html_url,
      },
      201,
      headers,
    );
  },
};
