/* global ReadableStream, TextEncoder */
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { call, envelope, job, makeEnv, submit, JOB_KEY } from "./helpers.js";

const DAY = 86400;
const only = (env) => env.DB.sqlite.prepare("SELECT * FROM submissions").get();

test("the body is hashed as read, not encoded a second time", async (t) => {
  const env = makeEnv();
  const body = envelope(1);
  // Bytes, so the Request does not encode the string itself.
  const sent = new TextEncoder().encode(body);
  const real = TextEncoder.prototype.encode;
  const encoded = [];
  t.mock.method(TextEncoder.prototype, "encode", function (text) {
    encoded.push(text);
    return real.call(this, text);
  });
  assert.equal((await submit(env, sent)).status, 202);
  assert.ok(!encoded.includes(body));
});

test("a small body takes no megabyte buffer", async (t) => {
  const Real = globalThis.Uint8Array;
  const sizes = [];
  globalThis.Uint8Array = class extends Real {
    constructor(...args) {
      super(...args);
      if (typeof args[0] === "number") sizes.push(args[0]);
    }
  };
  t.after(() => {
    globalThis.Uint8Array = Real;
  });
  assert.equal((await submit(makeEnv())).status, 202);
  assert.ok(Math.max(0, ...sizes) < 64 * 1024, `allocated ${sizes}`);
});

test("a body sent in pieces is stored whole, and a resend finds it", async () => {
  const env = makeEnv();
  const bytes = new TextEncoder().encode('{"a":"漫é"}');
  // Cut inside a character.
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes.slice(0, 7));
      controller.enqueue(bytes.slice(7));
      controller.close();
    },
  });
  const first = await (await submit(env, stream)).json();
  assert.equal(only(env).body, '{"a":"漫é"}');
  const again = await (await submit(env, '{"a":"漫é"}')).json();
  assert.equal(again.id, first.id);
});

test("the job key counts only as a Bearer token", async () => {
  const env = makeEnv();
  for (const Authorization of [JOB_KEY, `Basic ${JOB_KEY}`]) {
    const res = await call(env, "GET", "/v1/queue/next", {
      headers: { Authorization },
    });
    assert.equal(res.status, 401, Authorization);
  }
});

test("cleanup: the address hash goes a day after a submission is finished", async () => {
  const env = makeEnv();
  const insert = env.DB.sqlite.prepare(
    `INSERT INTO submissions
       (id, received_at, updated_at, ip_hash, body_sha256, body, state)
     VALUES (?, ?, ?, 'h', ?, ?, ?)`,
  );
  const now = Math.floor(Date.now() / 1000);
  const seed = (id, state, age, body = "x") =>
    insert.run(id, now - 2 * age, now - age, id, body, state);
  seed("published", "published", DAY + 60);
  seed("refused-cleared", "refused", DAY + 60, null);
  seed("just-done", "published", DAY - 60);
  seed("open", "waiting_second_install", 5 * DAY);
  await worker.scheduled({}, env);
  const row = (id) =>
    env.DB.sqlite.prepare("SELECT * FROM submissions WHERE id = ?").get(id);
  assert.equal(row("published").ip_hash, null);
  assert.equal(row("published").body, "x");
  assert.equal(row("refused-cleared").ip_hash, null);
  assert.equal(row("just-done").ip_hash, "h");
  assert.equal(row("open").ip_hash, "h");
});

// Unpausing is the user's step once the hostname is in the file.
test("intake stays paused until the hostname is set up", () => {
  const config = readFileSync(
    new URL("../wrangler.toml", import.meta.url),
    "utf8",
  );
  const routed = /^\[\[routes\]\]$/m.test(config);
  assert.match(
    config,
    routed ? /^PAUSED = "(true|false)"$/m : /^PAUSED = "true"$/m,
  );
});

test("a repeated result with another kind conflicts", async () => {
  const env = makeEnv();
  const { id } = await (await submit(env)).json();
  const done = { state: "refused", reasons: ["x"], kind: "lines" };
  const send = async (data) =>
    (await job(env, "POST", `/v1/queue/${id}/result`, data)).status;
  assert.equal(await send(done), 200);
  assert.equal(await send(done), 200);
  assert.equal(await send({ ...done, kind: undefined }), 200);
  assert.equal(await send({ ...done, kind: "glossary" }), 409);
  assert.equal(only(env).kind, "lines");
});

test("cleanup finds finished submissions by the time they finished", async () => {
  const env = makeEnv();
  const { prepare } = env.DB;
  const seen = [];
  env.DB.prepare = (sql) => (seen.push(sql), prepare(sql));
  await worker.scheduled({}, env);
  const queries = seen.filter((sql) => /submissions/.test(sql));
  assert.ok(queries.length > 0);
  for (const sql of queries) {
    const args = Array((sql.match(/\?/g) || []).length).fill(0);
    const plan = env.DB.sqlite
      .prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .all(...args)
      .map((step) => step.detail)
      .join("; ");
    assert.match(plan, /state=\? AND updated_at<\?/, sql);
  }
});
