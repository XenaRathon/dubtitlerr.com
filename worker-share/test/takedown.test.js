import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import {
  SITE,
  call,
  envelope,
  job,
  makeEnv,
  submit,
  takedown,
  takedownFields,
} from "./helpers.js";

const CONTACT = takedownFields.contact;
const stored = (env) => env.DB.sqlite.prepare("SELECT * FROM takedowns").all();
const pending = async (env, query = "") =>
  (await job(env, "GET", `/v1/queue/takedowns${query}`)).json();

function captureLogs(t) {
  const logs = [];
  for (const level of ["log", "warn", "error", "info"]) {
    t.mock.method(console, level, (...args) => logs.push(args.join(" ")));
  }
  return logs;
}

test("stores a takedown and echoes and logs nothing from it", async (t) => {
  const logs = captureLogs(t);
  const env = makeEnv();
  const res = await takedown(env);
  assert.equal(res.status, 202);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(stored(env)[0].contact, CONTACT);
  assert.ok(!logs.join("\n").includes(CONTACT));
});

test("a database failure does not put the request in the log", async (t) => {
  const logs = captureLogs(t);
  const env = makeEnv({
    DB: {
      prepare: () => ({
        bind: () => {
          throw new Error(`failed near ${CONTACT}`);
        },
      }),
    },
  });
  const res = await takedown(env);
  assert.equal(res.status, 503);
  assert.ok(!(await res.text()).includes(CONTACT));
  assert.ok(logs.length > 0);
  assert.ok(!logs.join("\n").includes(CONTACT));
});

test("no public route reads a takedown back", async () => {
  const env = makeEnv();
  await takedown(env);
  const { id } = stored(env)[0];
  for (const path of [
    "/v1/takedown",
    `/v1/takedown/${id}`,
    `/v1/submissions/${id}`,
  ]) {
    const res = await call(env, "GET", path);
    assert.ok(res.status >= 400, path);
    assert.ok(!(await res.text()).includes(CONTACT));
  }
});

test("browser origin: the site only, with preflight", async () => {
  const env = makeEnv();
  const preflight = await call(env, "OPTIONS", "/v1/takedown", {
    headers: { Origin: SITE },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), SITE);
  const foreign = await takedown(env, takedownFields, {
    headers: { Origin: "https://example.com" },
  });
  assert.equal(foreign.status, 403);
  assert.equal(stored(env).length, 0);
});

test("a rights holder can post without a browser", async () => {
  const env = makeEnv();
  const res = await call(env, "POST", "/v1/takedown", {
    body: JSON.stringify(takedownFields),
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(res.status, 202);
});

test("refuses missing fields, long bodies and other content types", async () => {
  const env = makeEnv();
  for (const field of Object.keys(takedownFields)) {
    const res = await takedown(env, { ...takedownFields, [field]: "  " });
    assert.equal(res.status, 400, field);
  }
  assert.equal((await takedown(env, null)).status, 400);
  const long = { ...takedownFields, reason: "x".repeat(17 * 1024) };
  assert.equal((await takedown(env, long)).status, 413);
  const form = await takedown(env, takedownFields, {
    headers: { "Content-Type": "text/plain" },
  });
  assert.equal(form.status, 415);
  assert.equal(stored(env).length, 0);
});

test("limit: 5 an hour per address, and a resend is stored once", async () => {
  const env = makeEnv();
  for (let n = 0; n < 5; n += 1) {
    const res = await takedown(env, { ...takedownFields, episode: `E${n}` });
    assert.equal(res.status, 202);
  }
  const sixth = await takedown(env, { ...takedownFields, episode: "E5" });
  assert.equal(sixth.status, 429);
  assert.equal(
    (await takedown(env, { ...takedownFields, episode: "E0" })).status,
    202,
  );
  assert.equal(stored(env).length, 5);
});

test("pause stops takedowns too", async () => {
  const env = makeEnv({ PAUSED: "true" });
  assert.equal((await takedown(env)).status, 503);
});

test("the job lists pending takedowns in pages, marks and closes them", async () => {
  const env = makeEnv();
  const insert = env.DB.sqlite.prepare(
    "INSERT INTO takedowns (id, received_at, updated_at, ip_hash, request_sha256, show, episode, reason, contact) VALUES (?, ?, ?, 'h', ?, 's', 'e', 'r', 'c')",
  );
  for (let n = 0; n < 51; n += 1)
    insert.run(`t${String(n).padStart(2, "0")}`, n, n, `x${n}`);
  const page = await pending(env);
  assert.equal(page.takedowns.length, 50);
  assert.equal(page.more, true);
  assert.equal(page.takedowns[0].id, "t00");
  assert.equal(page.takedowns[0].contact, "c");
  const mark = (id, state) =>
    job(env, "POST", `/v1/queue/takedowns/${id}`, { state });
  assert.equal((await mark("t00", "notified")).status, 200);
  assert.equal((await mark("t00", "notified")).status, 200);
  const rest = await pending(env);
  assert.equal(rest.more, false);
  assert.equal(rest.takedowns[0].id, "t01");
  assert.equal((await pending(env, "?state=notified")).takedowns[0].id, "t00");
  assert.equal((await mark("t00", "closed")).status, 200);
  assert.equal((await mark("t00", "closed")).status, 200);
  assert.equal((await mark("t00", "notified")).status, 409);
  assert.equal((await mark("nope", "closed")).status, 404);
  assert.equal((await mark("t01", "open")).status, 400);
});

test("cleanup: refused text goes after 30 days, contacts 90 days after closing", async () => {
  const env = makeEnv();
  const send = async (n) => (await (await submit(env, envelope(n))).json()).id;
  const old = await send(1);
  const recent = await send(2);
  const waiting = await send(3);
  for (const id of [old, recent]) {
    await job(env, "POST", `/v1/queue/${id}/result`, {
      state: "refused",
      reasons: ["x"],
    });
  }
  await takedown(env);
  await takedown(env, { ...takedownFields, episode: "E2" });
  const [closed] = stored(env);
  await job(env, "POST", `/v1/queue/takedowns/${closed.id}`, {
    state: "closed",
  });
  const day = 86400;
  env.DB.sqlite
    .prepare("UPDATE submissions SET updated_at = updated_at - ? WHERE id = ?")
    .run(31 * day, old);
  env.DB.sqlite
    .prepare("UPDATE submissions SET updated_at = updated_at - ? WHERE id = ?")
    .run(31 * day, waiting);
  env.DB.sqlite.exec(
    `UPDATE takedowns SET updated_at = updated_at - ${91 * day}`,
  );
  const originalHash = stored(env).find(
    (r) => r.id === closed.id,
  ).request_sha256;
  await worker.scheduled({}, env);
  const body = (id) =>
    env.DB.sqlite.prepare("SELECT body FROM submissions WHERE id = ?").get(id)
      .body;
  assert.equal(body(old), null);
  assert.equal(body(recent), envelope(2));
  assert.equal(body(waiting), envelope(3));
  const after = stored(env);
  assert.equal(after.find((r) => r.id === closed.id).contact, null);
  assert.equal(after.find((r) => r.id !== closed.id).contact, CONTACT);
  // The hash covers the contact, so a guess could be confirmed against it.
  assert.notEqual(
    after.find((r) => r.id === closed.id).request_sha256,
    originalHash,
  );
  // A second run finds nothing left to rewrite.
  const changes = () =>
    env.DB.sqlite.prepare("SELECT total_changes() AS n").get().n;
  const before = changes();
  await worker.scheduled({}, env);
  assert.equal(changes(), before);
});
