import test from "node:test";
import assert from "node:assert/strict";
import { call, envelope, job, makeEnv, submit } from "./helpers.js";

const wanted = "Some Show/Season 01/Caf\u00e9 Night";
const bodyFor = (key, extra = {}) =>
  JSON.stringify({
    schema: 1,
    kind: "lines",
    ...extra,
    payload: { episode_key: key },
  });
const glossary = JSON.stringify({
  schema: 1,
  kind: "glossary",
  payload: { show_file: "Some Show.json" },
});
const hexId = (n) => n.toString(16).padStart(48, "0");

// All received in the same second, stored in reverse so the order is the query's.
function seed(env, rows) {
  const insert = env.DB.sqlite.prepare(
    `INSERT INTO submissions
       (id, received_at, updated_at, ip_hash, body_sha256, body, body_bytes, state, reasons)
     VALUES (?, 7, 7, 'h', ?, ?, ?, ?, ?)`,
  );
  for (let n = rows.length - 1; n >= 0; n -= 1) {
    const { body, state = "queued" } = rows[n];
    insert.run(
      hexId(n),
      `x${n}`,
      body,
      body === null ? 0 : Buffer.byteLength(body),
      state,
      state === "refused" ? '["x"]' : null,
    );
  }
}

const snapshot = (env) =>
  env.DB.sqlite.prepare("SELECT * FROM submissions ORDER BY id").all();

const list = async (env, query = "") => {
  const res = await job(env, "GET", `/v1/queue/stored${query}`);
  assert.equal(res.status, 200);
  return res.json();
};

// Stands in for the job: the Worker does no matching.
const fold = (text) => text.normalize("NFC").toLowerCase();
const matches = (text) =>
  fold(JSON.parse(text).payload.episode_key ?? "") === fold(wanted);

test("the job reaches every stored body and deletes one episode's", async () => {
  const env = makeEnv();
  const states = ["queued", "waiting_second_install", "published", "refused"];
  const rows = Array.from({ length: 130 }, (_, n) => ({
    state: states[n % 4],
    // Matches sit in every state and on every page.
    body: bodyFor(n % 3 === 0 ? wanted : `Some Show/Season 01/Other ${n}`),
  }));
  rows[1].body = bodyFor("some show/SEASON 01/cafe\u0301 night");
  rows[2].body = bodyFor(wanted, { unexpected: true, schema: 99 });
  rows[4].body = glossary;
  for (let n = 5; n < 130; n += 10) rows[n].body = null;
  seed(env, rows);

  const target = rows.flatMap((row, n) =>
    row.body !== null && matches(row.body) ? [hexId(n)] : [],
  );
  const stored = rows.flatMap((row, n) =>
    row.body === null ? [] : [hexId(n)],
  );
  assert.ok(target.includes(hexId(1)) && target.includes(hexId(2)));
  const before = snapshot(env);

  const seen = [];
  let query = "";
  for (let pages = 0; pages < 10; pages += 1) {
    const page = await list(env, query);
    assert.ok(page.submissions.length <= 50);
    for (const item of page.submissions) {
      assert.deepEqual(Object.keys(item), ["id", "received_at"]);
      seen.push(item.id);
      const body = await job(env, "GET", `/v1/queue/${item.id}/body`);
      assert.equal(body.status, 200);
      // Deleted during the walk, so the next page must not move.
      if (matches(await body.text())) {
        const gone = await job(env, "DELETE", `/v1/queue/${item.id}/body`);
        assert.equal(gone.status, 200);
      }
    }
    if (!page.more) {
      assert.equal(page.next, undefined);
      break;
    }
    query = `?after=${encodeURIComponent(page.next)}`;
  }

  assert.deepEqual(seen, stored);
  const after = snapshot(env);
  for (const [n, row] of after.entries()) {
    if (target.includes(row.id)) {
      assert.equal(row.body, null, row.id);
      assert.equal(row.body_bytes, 0);
      assert.ok(["published", "refused"].includes(row.state));
    } else {
      assert.deepEqual(row, before[n]);
    }
  }
});

test("a submission that arrived through the public route is listed", async () => {
  const env = makeEnv();
  const { id } = await (await submit(env, envelope())).json();
  const page = await list(env);
  assert.equal(page.more, false);
  assert.deepEqual(
    page.submissions.map((item) => item.id),
    [id],
  );
});

test("the stored list needs the job key", async () => {
  const env = makeEnv();
  seed(env, [{ body: bodyFor(wanted) }]);
  for (const key of [null, "", "wrong-key"]) {
    const res = await job(env, "GET", "/v1/queue/stored", undefined, key);
    assert.equal(res.status, 401, String(key));
    assert.ok(!(await res.text()).includes(hexId(0)));
  }
  assert.equal((await call(env, "GET", "/v1/queue/stored")).status, 401);
});

test("the stored list is read-only and refuses a malformed cursor", async () => {
  const env = makeEnv();
  seed(env, [{ body: bodyFor(wanted) }]);
  for (const method of ["POST", "DELETE"]) {
    const res = await job(env, method, "/v1/queue/stored");
    assert.equal(res.status, 405, method);
    assert.equal(res.headers.get("allow"), "GET");
  }
  for (const after of ["", "7", "x.abc", "7.", "7.a b"]) {
    const res = await job(
      env,
      "GET",
      `/v1/queue/stored?after=${encodeURIComponent(after)}`,
    );
    assert.equal(res.status, 400, JSON.stringify(after));
  }
});

test("a page is read from an index, without opening the bodies", async () => {
  const env = makeEnv();
  const seen = [];
  const { prepare } = env.DB;
  env.DB.prepare = (sql) => {
    seen.push(sql);
    return prepare(sql);
  };
  await list(env);
  const plan = env.DB.sqlite
    .prepare(`EXPLAIN QUERY PLAN ${seen.at(-1)}`)
    .all(7, "a", 51)
    .map((step) => step.detail)
    .join("\n");
  assert.match(plan, /USING COVERING INDEX submissions_stored_by_time/);
  assert.doesNotMatch(plan, /TEMP B-TREE/);
});
