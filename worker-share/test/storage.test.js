import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import {
  envelope,
  job,
  makeEnv,
  submit,
  takedown,
  takedownFields,
} from "./helpers.js";

const MIB = 1024 * 1024;
const CAP = 200 * MIB;
const DAY = 86400;
const now = () => Math.floor(Date.now() / 1000);

// A stored row from days ago, so it is outside every rate window. `bytes` is
// what the row says it holds; the body itself stays tiny.
function seed(env, id, { bytes = 1, state = "queued", age = 2 * DAY } = {}) {
  env.DB.sqlite
    .prepare(
      `INSERT INTO submissions
         (id, received_at, updated_at, ip_hash, body_sha256, body, body_bytes, state)
       VALUES (?, ?, ?, 'h', ?, 'x', ?, ?)`,
    )
    .run(id, now() - age, now() - age, id, bytes, state);
}
const row = (env, id) =>
  env.DB.sqlite.prepare("SELECT * FROM submissions WHERE id = ?").get(id);
const hexId = (c) => c.repeat(48);

test("records the size of a body in bytes, not characters", async () => {
  const env = makeEnv();
  await submit(env, '{"a":"漫é"}');
  const stored = env.DB.sqlite.prepare("SELECT * FROM submissions").get();
  assert.equal(stored.body_bytes, 13);
});

test("full: stored text stops at the cap with 507", async () => {
  const env = makeEnv();
  const body = envelope(1);
  seed(env, "a", { bytes: CAP - body.length, state: "published" });
  assert.equal((await submit(env, body)).status, 202);
  const res = await submit(env, envelope(2));
  assert.equal(res.status, 507);
  assert.equal(res.headers.get("retry-after"), "3600");
  assert.deepEqual(await res.json(), { error: "Intake is full" });
  // A resend of an accepted one still gets its id back.
  assert.equal((await submit(env, body)).status, 202);
});

test("full: clearing a body frees its space", async () => {
  const env = makeEnv();
  seed(env, hexId("a"), { bytes: CAP });
  assert.equal((await submit(env)).status, 507);
  await job(env, "DELETE", `/v1/queue/${hexId("a")}/body`);
  assert.equal(row(env, hexId("a")).body_bytes, 0);
  assert.equal((await submit(env)).status, 202);
});

test("full: takedowns are still taken", async () => {
  const env = makeEnv();
  seed(env, "a", { bytes: CAP });
  assert.equal((await submit(env)).status, 507);
  assert.equal((await takedown(env)).status, 202);
});

test("full: at most 1000 open submissions", async () => {
  const env = makeEnv();
  for (let n = 0; n < 999; n += 1) {
    seed(env, `s${n}`, {
      state: n % 2 ? "queued" : "waiting_second_install",
    });
  }
  seed(env, "done", { state: "published" });
  assert.equal((await submit(env, envelope(1))).status, 202);
  assert.equal((await submit(env, envelope(2))).status, 507);
});

test("full: at most 1000 takedowns not yet closed", async () => {
  const env = makeEnv();
  const insert = env.DB.sqlite.prepare(
    `INSERT INTO takedowns
       (id, received_at, updated_at, ip_hash, request_sha256, show, episode, reason, contact, state)
     VALUES (?, 0, 0, 'h', ?, 's', 'e', 'r', 'c', ?)`,
  );
  for (let n = 0; n < 999; n += 1) insert.run(`t${n}`, `x${n}`, "notified");
  insert.run("done", "done", "closed");
  assert.equal((await takedown(env)).status, 202);
  const res = await takedown(env, { ...takedownFields, episode: "E2" });
  assert.equal(res.status, 507);
  // The same one again is already stored.
  assert.equal((await takedown(env)).status, 202);
});

test("cleanup: refused text goes after a day and frees its space", async () => {
  const env = makeEnv();
  seed(env, "old", { bytes: 500, state: "refused", age: DAY + 60 });
  seed(env, "new", { bytes: 500, state: "refused", age: DAY - 60 });
  await worker.scheduled({}, env);
  assert.equal(row(env, "old").body, null);
  assert.equal(row(env, "old").body_bytes, 0);
  assert.equal(row(env, "new").body, "x");
});

test("cleanup: refused rows are forgotten after 90 days", async () => {
  const env = makeEnv();
  seed(env, "old", { state: "refused", age: 91 * DAY });
  seed(env, "kept", { state: "refused", age: 89 * DAY });
  seed(env, "published", { state: "published", age: 91 * DAY });
  seed(env, "open", { state: "waiting_second_install", age: 91 * DAY });
  await worker.scheduled({}, env);
  assert.equal(row(env, "old"), undefined);
  for (const id of ["kept", "published", "open"]) assert.ok(row(env, id), id);
});

// The queries a request ran, leaving out the INSERT that decides it.
function watch(env) {
  const { prepare } = env.DB;
  const seen = [];
  env.DB.prepare = (sql) => (seen.push(sql), prepare(sql));
  return () => seen.filter((sql) => !/^\s*INSERT/.test(sql));
}

test("a network over its limit does not cost a count of the whole intake", async () => {
  const env = makeEnv();
  for (let n = 0; n < 60; n += 1) await submit(env, envelope(n));
  const queries = watch(env);
  assert.equal((await submit(env, envelope(60))).status, 429);
  assert.ok(queries().length > 0);
  for (const sql of queries()) assert.match(sql, /ip_hash = \?/);
});

test("a network over its takedown limit costs no count of all takedowns", async () => {
  const env = makeEnv();
  const send = (n) => takedown(env, { ...takedownFields, episode: `E${n}` });
  for (let n = 0; n < 5; n += 1) await send(n);
  const queries = watch(env);
  assert.equal((await send(5)).status, 429);
  assert.ok(queries().length > 0);
  for (const sql of queries()) assert.match(sql, /ip_hash = \?/);
});
