import test from "node:test";
import assert from "node:assert/strict";
import { envelope, makeEnv, submit, takedown, takedownFields } from "./helpers.js";

const count = (env, table) =>
  env.DB.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
const fields = (n) => ({ ...takedownFields, episode: `E${n}` });
const v6 = (network, host) => `2001:db8:0:${network}::${host.toString(16)}`;

test("one IPv6 /64 shares the submission limit and resends", async () => {
  const env = makeEnv();
  for (let n = 0; n < 60; n += 1) {
    const res = await submit(env, envelope(n), { ip: v6(1, n + 1) });
    assert.equal(res.status, 202);
  }
  assert.equal(
    (await submit(env, envelope(60), { ip: v6(1, 99) })).status,
    429,
  );
  // The same network written in full is still the same network.
  const long = "2001:0DB8:0000:0001:aaaa:bbbb:cccc:dddd";
  assert.equal((await submit(env, envelope(61), { ip: long })).status, 429);
  const resend = await submit(env, envelope(0), { ip: long });
  assert.equal(resend.status, 202);
  assert.equal(count(env, "submissions"), 60);
  assert.equal(
    (await submit(env, envelope(60), { ip: v6(2, 1) })).status,
    202,
  );
});

test("an IPv4 address written as IPv6 is that address, not a shared /64", async () => {
  const env = makeEnv();
  const id = async (ip) =>
    (await (await submit(env, envelope(), { ip })).json()).id;
  const first = await id("192.0.2.7");
  assert.equal(await id("::ffff:192.0.2.7"), first);
  assert.notEqual(await id("::ffff:192.0.2.8"), first);
});

test("the burst limit is keyed on the network", async () => {
  const keys = [];
  const env = makeEnv({
    BURST_LIMITER: {
      limit: async ({ key }) => (keys.push(key), { success: true }),
    },
  });
  await submit(env, envelope(), { ip: v6(1, 1) });
  await submit(env, envelope(), { ip: v6(1, 2) });
  await takedown(env, takedownFields, { ip: v6(1, 3) });
  await takedown(env, takedownFields, { ip: v6(1, 4) });
  assert.equal(keys[0], keys[1]);
  assert.equal(keys[2], keys[3]);
});

test("one IPv6 /64 shares the takedown limit and resends", async () => {
  const env = makeEnv();
  for (let n = 0; n < 5; n += 1) {
    const res = await takedown(env, fields(n), { ip: v6(1, n + 1) });
    assert.equal(res.status, 202);
  }
  const over = await takedown(env, fields(5), { ip: v6(1, 50) });
  assert.equal(over.status, 429);
  const resend = await takedown(env, fields(0), { ip: v6(1, 51) });
  assert.equal(resend.status, 202);
  assert.equal(count(env, "takedowns"), 5);
});

// Moves every stored takedown back in time, so no test touches the clock.
const age = (env, seconds) =>
  env.DB.sqlite.exec(
    `UPDATE takedowns SET received_at = received_at - ${seconds}`,
  );

test("limit: 20 takedowns a day per network", async () => {
  const env = makeEnv();
  for (let n = 0; n < 20; n += 1) {
    assert.equal((await takedown(env, fields(n))).status, 202, `#${n}`);
    if (n % 5 === 4) age(env, 3601);
  }
  assert.equal((await takedown(env, fields(20))).status, 429);
  age(env, 86400);
  assert.equal((await takedown(env, fields(20))).status, 202);
});

test("limit: 100 takedowns a day over all networks", async () => {
  const env = makeEnv();
  for (let n = 0; n < 100; n += 1) {
    const ip = `203.0.113.${Math.floor(n / 5)}`;
    assert.equal((await takedown(env, fields(n), { ip })).status, 202);
  }
  const res = await takedown(env, fields(100), { ip: "192.0.2.50" });
  assert.equal(res.status, 429);
  age(env, 86400);
  assert.equal(
    (await takedown(env, fields(100), { ip: "192.0.2.50" })).status,
    202,
  );
});
