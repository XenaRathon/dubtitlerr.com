/* global Response, ReadableStream, TextEncoder */
import test from "node:test";
import assert from "node:assert/strict";
import { call, envelope, job, makeEnv, submit } from "./helpers.js";

const MIB = 1024 * 1024;
const rows = (env) => env.DB.sqlite.prepare("SELECT * FROM submissions").all();

test("accepts a submission and stores the exact bytes, unparsed", async () => {
  const env = makeEnv();
  const body = '\ufeff{ "kind" : "lines", not valid json é 漫 }\n';
  const res = await submit(env, body);
  assert.equal(res.status, 202);
  const { id, status_url } = await res.json();
  assert.match(id, /^[0-9a-f]{48}$/);
  assert.equal(status_url, `https://share.test/v1/submissions/${id}`);
  assert.equal(rows(env)[0].body, body);
  assert.equal(rows(env)[0].state, "queued");
});

test("stores a hash of the address, never the address", async () => {
  const env = makeEnv();
  await submit(env, envelope(), { ip: "198.51.100.7" });
  assert.match(rows(env)[0].ip_hash, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(rows(env)).includes("198.51.100.7"));
});

test("body cap: exactly 1 MiB is accepted, one byte more is 413", async () => {
  const env = makeEnv();
  const atCap = `{${" ".repeat(MIB - 2)}}`;
  assert.equal((await submit(env, atCap)).status, 202);
  assert.equal((await submit(env, `${atCap} `)).status, 413);
  assert.equal(rows(env).length, 1);
});

test("body cap holds for a streamed body with no declared length", async () => {
  const env = makeEnv();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(`{${" ".repeat(MIB)}}`));
      controller.close();
    },
  });
  assert.equal((await submit(env, stream)).status, 413);
});

test("refuses what cannot be a JSON envelope", async () => {
  const env = makeEnv();
  for (const body of [
    "",
    "[1]",
    "text",
    new Uint8Array([123, 0xff, 125]),
    '{"a":"\u0000"}',
  ]) {
    assert.equal((await submit(env, body)).status, 400, String(body));
  }
  const plain = await submit(env, envelope(), {
    headers: { "Content-Type": "text/plain" },
  });
  assert.equal(plain.status, 415);
  assert.equal(rows(env).length, 0);
});

test("a resend of the same bytes returns the first submission", async () => {
  const env = makeEnv();
  const first = await (await submit(env)).json();
  const again = await submit(env);
  assert.equal(again.status, 202);
  assert.equal((await again.json()).id, first.id);
  assert.equal(rows(env).length, 1);
  // Another install's identical bytes are its own submission.
  const other = await (
    await submit(env, envelope(), { ip: "192.0.2.9" })
  ).json();
  assert.notEqual(other.id, first.id);
});

test("unknown paths are 404 and wrong methods 405", async () => {
  const env = makeEnv();
  assert.equal((await call(env, "GET", "/")).status, 404);
  assert.equal((await call(env, "GET", "/v1/submissions")).status, 405);
  assert.ok((await call(env, "PUT", "/v1/takedown")) instanceof Response);
  assert.equal((await call(env, "PUT", "/v1/takedown")).status, 405);
});

async function fill(env, count, ip = "192.0.2.1", from = 0) {
  for (let n = from; n < from + count; n += 1) {
    assert.equal((await submit(env, envelope(n), { ip })).status, 202, `#${n}`);
  }
}

// Moves every stored row back in time, so no test touches the clock.
const age = (env, seconds) =>
  env.DB.sqlite.exec(
    `UPDATE submissions SET received_at = received_at - ${seconds}`,
  );

test("limit: 60 an hour per address", async () => {
  const env = makeEnv();
  await fill(env, 60);
  const res = await submit(env, envelope(60));
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("retry-after"), "3600");
  await fill(env, 1, "192.0.2.2", 100);
  // A resend of an accepted one still gets its id back.
  assert.equal((await submit(env, envelope(0))).status, 202);
  age(env, 3601);
  await fill(env, 1, "192.0.2.1", 60);
});

test("limit: 200 a day per address", async () => {
  const env = makeEnv();
  for (let block = 0; block < 4; block += 1) {
    await fill(env, 50, "192.0.2.1", block * 50);
    age(env, 3601);
  }
  assert.equal((await submit(env, envelope(999))).status, 429);
  age(env, 86400);
  await fill(env, 1, "192.0.2.1", 999);
});

test("limit: 1000 a day over all addresses", async () => {
  const env = makeEnv();
  for (let n = 0; n < 20; n += 1) await fill(env, 50, `203.0.113.${n}`, n * 50);
  // Done with, so this is the day's limit and not the cap on open rows.
  env.DB.sqlite.exec("UPDATE submissions SET state = 'published'");
  assert.equal(
    (await submit(env, envelope(5000), { ip: "192.0.2.50" })).status,
    429,
  );
});

test("parallel submissions cannot pass the limit together", async () => {
  const env = makeEnv();
  await fill(env, 59);
  const results = await Promise.all(
    [1, 2, 3, 4, 5].map((n) => submit(env, envelope(100 + n))),
  );
  assert.equal(results.filter((r) => r.status === 202).length, 1);
  assert.equal(rows(env).length, 60);
});

test("burst limiter: 429 when over, 503 when missing or failing", async (t) => {
  t.mock.method(console, "error", () => {});
  const over = makeEnv({
    BURST_LIMITER: { limit: async () => ({ success: false }) },
  });
  assert.equal((await submit(over)).status, 429);
  for (const BURST_LIMITER of [
    undefined,
    { limit: async () => Promise.reject(new Error("down")) },
  ]) {
    assert.equal((await submit(makeEnv({ BURST_LIMITER }))).status, 503);
  }
});

test("fails closed with no salt or no database", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const overrides of [{ SUBMIT_IP_SALT: "" }, { DB: undefined }]) {
    assert.equal((await submit(makeEnv(overrides))).status, 503);
  }
});

test("pause: anything but the exact string false stops intake and the queue", async () => {
  const env = makeEnv();
  const { id } = await (await submit(env)).json();
  for (const PAUSED of ["true", "FALSE", "", undefined, false]) {
    env.PAUSED = PAUSED;
    assert.equal((await submit(env, envelope(1))).status, 503, String(PAUSED));
    assert.equal((await job(env, "GET", "/v1/queue/next")).status, 503);
    assert.equal((await job(env, "GET", `/v1/queue/${id}/body`)).status, 503);
    assert.equal((await job(env, "GET", "/v1/queue/stored")).status, 503);
  }
  // Reading a status and recording a finished result stay open.
  assert.equal((await call(env, "GET", `/v1/submissions/${id}`)).status, 200);
  const done = await job(env, "POST", `/v1/queue/${id}/result`, {
    state: "published",
    pr_url: "https://github.com/o/r/pull/1",
  });
  assert.equal(done.status, 200);
  assert.equal(rows(env).length, 1);
});
