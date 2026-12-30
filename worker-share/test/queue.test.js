import test from "node:test";
import assert from "node:assert/strict";
import { call, envelope, job, makeEnv, submit } from "./helpers.js";

const PR = "https://github.com/XenaRathon/DubTitlerr-subtitles/pull/1";
const send = async (env, n = 0) =>
  (await (await submit(env, envelope(n))).json()).id;
const status = async (env, id) =>
  (await call(env, "GET", `/v1/submissions/${id}`)).json();
const result = (env, id, data) =>
  job(env, "POST", `/v1/queue/${id}/result`, data);

test("every queue route refuses a missing or wrong key", async () => {
  const env = makeEnv();
  const id = await send(env);
  const routes = [
    ["GET", "/v1/queue/next"],
    ["GET", `/v1/queue/${id}/body`],
    ["DELETE", `/v1/queue/${id}/body`],
    ["POST", `/v1/queue/${id}/result`],
    ["GET", "/v1/queue/takedowns"],
    ["POST", "/v1/queue/takedowns/x"],
    ["GET", "/v1/queue/nothing"],
  ];
  for (const [method, path] of routes) {
    for (const key of [null, "", "wrong", "test-job-key2"]) {
      const res = await job(env, method, path, undefined, key);
      assert.equal(res.status, 401, `${method} ${path} ${key}`);
    }
  }
  assert.equal((await status(env, id)).status, "queued");
});

test("an unset or empty job key lets nobody in", async (t) => {
  t.mock.method(console, "error", () => {});
  for (const SUBMIT_JOB_KEY of [undefined, ""]) {
    const env = makeEnv({ SUBMIT_JOB_KEY });
    for (const key of [null, "", "undefined"]) {
      const res = await job(env, "GET", "/v1/queue/next", undefined, key);
      assert.equal(res.status, 503);
    }
  }
});

test("the queue hands out the oldest first, with its exact body", async () => {
  const env = makeEnv();
  assert.equal((await job(env, "GET", "/v1/queue/next")).status, 204);
  const first = await send(env, 1);
  const second = await send(env, 2);
  const next = await (await job(env, "GET", "/v1/queue/next")).json();
  assert.equal(next.id, first);
  assert.match(next.ip_hash, /^[0-9a-f]{64}$/);
  assert.equal(next.body, undefined);
  const body = await job(env, "GET", `/v1/queue/${first}/body`);
  assert.equal(await body.text(), envelope(1));
  await result(env, first, { state: "published", pr_url: PR, kind: "lines" });
  assert.equal(
    (await (await job(env, "GET", "/v1/queue/next")).json()).id,
    second,
  );
});

test("lifecycle: queued, waiting_second_install, published", async () => {
  const env = makeEnv();
  const id = await send(env);
  assert.deepEqual(await status(env, id), { id, status: "queued" });
  await result(env, id, { state: "waiting_second_install" });
  assert.deepEqual(await status(env, id), {
    id,
    status: "waiting_second_install",
  });
  const published = { state: "published", pr_url: PR };
  assert.equal((await result(env, id, published)).status, 200);
  assert.deepEqual(await status(env, id), {
    id,
    status: "published",
    pr_url: PR,
  });
});

test("a refusal shows every reason and nothing private", async () => {
  const env = makeEnv();
  const id = await send(env);
  await result(env, id, { state: "refused", reasons: ["thin_file", "link"] });
  const res = await call(env, "GET", `/v1/submissions/${id}`);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), {
    id,
    status: "refused",
    reasons: ["thin_file", "link"],
  });
});

test("a repeated result is accepted once; a different one conflicts", async () => {
  const env = makeEnv();
  const id = await send(env);
  const published = { state: "published", pr_url: PR };
  assert.equal((await result(env, id, published)).status, 200);
  assert.equal((await result(env, id, published)).status, 200);
  for (const data of [
    { state: "refused", reasons: ["x"] },
    { state: "waiting_second_install" },
    { state: "published", pr_url: `${PR}0` },
  ]) {
    assert.equal((await result(env, id, data)).status, 409, data.state);
  }
  assert.equal((await status(env, id)).pr_url, PR);
});

test("refuses a malformed result", async () => {
  const env = makeEnv();
  const id = await send(env);
  for (const data of [
    {},
    { state: "queued" },
    { state: "published" },
    { state: "published", pr_url: "javascript:alert(1)" },
    { state: "refused" },
    { state: "refused", reasons: [] },
    { state: "refused", reasons: [1] },
    { state: "waiting_second_install", kind: "other" },
    null,
  ]) {
    assert.equal(
      (await result(env, id, data)).status,
      400,
      JSON.stringify(data),
    );
  }
  assert.equal((await status(env, id)).status, "queued");
  const gone = await result(env, "0".repeat(48), {
    state: "waiting_second_install",
  });
  assert.equal(gone.status, 404);
  assert.equal(
    (await call(env, "GET", `/v1/submissions/${"0".repeat(48)}`)).status,
    404,
  );
});

test("clearing a body removes the text and refuses what was still queued", async () => {
  const env = makeEnv();
  const id = await send(env);
  assert.equal((await job(env, "DELETE", `/v1/queue/${id}/body`)).status, 200);
  assert.equal((await job(env, "DELETE", `/v1/queue/${id}/body`)).status, 200);
  assert.equal((await job(env, "GET", `/v1/queue/${id}/body`)).status, 404);
  assert.equal((await job(env, "GET", "/v1/queue/next")).status, 204);
  assert.deepEqual(await status(env, id), {
    id,
    status: "refused",
    reasons: ["removed"],
  });
  const row = env.DB.sqlite.prepare("SELECT body FROM submissions").get();
  assert.equal(row.body, null);
});
