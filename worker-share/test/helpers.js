/* global Request */
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/index.js";

export const SITE = "https://dubtitlerr.com";
export const JOB_KEY = "test-job-key";

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");

// The part of the D1 binding the Worker uses, over real SQLite and the real schema.
function fakeD1() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(SCHEMA);
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    run: async () => ({
      meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) },
    }),
  });
  return { prepare: (sql) => statement(sql), sqlite };
}

export function makeEnv(overrides = {}) {
  return {
    DB: fakeD1(),
    BURST_LIMITER: { limit: async () => ({ success: true }) },
    SUBMIT_JOB_KEY: JOB_KEY,
    SUBMIT_IP_SALT: "test-salt",
    PAUSED: "false",
    ...overrides,
  };
}

export function call(env, method, path, options = {}) {
  const { body, ip = "192.0.2.1", headers = {} } = options;
  const init = { method, headers: { "CF-Connecting-IP": ip, ...headers } };
  if (body !== undefined) {
    init.body = body;
    init.duplex = "half";
  }
  return worker.fetch(new Request(`https://share.test${path}`, init), env);
}

export const envelope = (n = 0) =>
  JSON.stringify({
    schema: 1,
    kind: "lines",
    app_version: "0.0.0",
    rights_text_version: "1",
    payload: { n },
  });

export function submit(env, body = envelope(), options = {}) {
  return call(env, "POST", "/v1/submissions", {
    ...options,
    body,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
}

export function job(env, method, path, data, key = JOB_KEY) {
  return call(env, method, path, {
    body: data === undefined ? undefined : JSON.stringify(data),
    headers: key === null ? {} : { Authorization: `Bearer ${key}` },
  });
}

export const takedownFields = {
  show: "Some Show",
  episode: "S01E01",
  reason: "I hold the rights",
  contact: "rights-holder-contact-value",
};

export function takedown(env, data = takedownFields, options = {}) {
  const { headers = {}, ...rest } = options;
  return call(env, "POST", "/v1/takedown", {
    ...rest,
    body: JSON.stringify(data),
    headers: { "Content-Type": "application/json", Origin: SITE, ...headers },
  });
}
