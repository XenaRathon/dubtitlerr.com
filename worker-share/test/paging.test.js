import test from "node:test";
import assert from "node:assert/strict";
import { job, makeEnv } from "./helpers.js";

// `count` takedowns that all arrived in the same second.
function seed(env, count, state = "open") {
  const insert = env.DB.sqlite.prepare(
    `INSERT INTO takedowns
       (id, received_at, updated_at, ip_hash, request_sha256, show, episode, reason, contact, state)
     VALUES (?, 7, 7, 'h', ?, 's', 'e', 'r', 'c', ?)`,
  );
  // Stored in reverse, so the order comes from the query and not from insertion.
  for (let n = count - 1; n >= 0; n -= 1) {
    insert.run(`t${String(n).padStart(3, "0")}`, `x${n}`, state);
  }
}
const list = async (env, query) =>
  (await job(env, "GET", `/v1/queue/takedowns?${query}`)).json();

test("every takedown is reachable by following the cursor", async () => {
  const env = makeEnv();
  seed(env, 120, "notified");
  const ids = [];
  let after = "";
  for (let pages = 0; pages < 5; pages += 1) {
    const page = await list(env, `state=notified${after}`);
    ids.push(...page.takedowns.map((t) => t.id));
    if (!page.more) {
      assert.equal(page.next, undefined);
      break;
    }
    after = `&after=${encodeURIComponent(page.next)}`;
  }
  assert.equal(ids.length, 120);
  assert.equal(new Set(ids).size, 120);
});

test("marking a page does not move the next one", async () => {
  const env = makeEnv();
  seed(env, 60);
  const first = await list(env, "state=open");
  for (const { id } of first.takedowns) {
    await job(env, "POST", `/v1/queue/takedowns/${id}`, { state: "notified" });
  }
  const second = await list(
    env,
    `state=open&after=${encodeURIComponent(first.next)}`,
  );
  assert.deepEqual(
    second.takedowns.map((t) => t.id),
    Array.from({ length: 10 }, (_, n) => `t0${n + 50}`),
  );
});

test("a malformed cursor is refused, not read as the start", async () => {
  const env = makeEnv();
  seed(env, 1);
  for (const after of ["", "7", "x.t000", "7.", "7.a b"]) {
    const res = await job(
      env,
      "GET",
      `/v1/queue/takedowns?after=${encodeURIComponent(after)}`,
    );
    assert.equal(res.status, 400, JSON.stringify(after));
  }
});
