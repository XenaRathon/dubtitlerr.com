// share-deploy.sh against stand-ins for npm, npx and Wrangler. No network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const source = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLACEHOLDER = "00000000-0000-0000-0000-000000000000";
const DB_ID = "11111111-2222-3333-4444-555555555555";
const made = [];
after(() => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

// Stands in for `npx --no-install wrangler ...`. Its account is state.json.
const STUB = `#!${process.execPath}
const fs = require("node:fs");
const path = require("node:path");
const tool = path.basename(process.argv[1]);
let args = process.argv.slice(2);
const file = process.env.STUB_STATE;
const state = JSON.parse(fs.readFileSync(file, "utf8"));
const save = () => fs.writeFileSync(file, JSON.stringify(state));
state.calls.push([tool, ...args]);
save();
if (tool === "npm") {
  if (args[0] !== "ci") process.exit(90);
  process.exit(0);
}
if (args[0] !== "--no-install" || args[1] !== "wrangler") process.exit(91);
args = args.slice(2);
const command = args.join(" ");
const failing = (name) => name && command.startsWith(name);
if (failing(state.fail)) { console.error("stub: failed " + state.fail); process.exit(1); }
const done = () => {
  if (failing(state.failAfter)) { console.error("stub: timed out"); process.exit(1); }
  process.exit(0);
};
const config = () => fs.readFileSync("wrangler.toml", "utf8");
if (command === "whoami --json") { console.log("{}"); done(); }
if (command === "d1 list --json") {
  console.log(state.listOutput ?? JSON.stringify(state.databases, null, 2));
  done();
}
if (command === "d1 create dubtitlerr-share") {
  if (state.databases.some((d) => d.name === "dubtitlerr-share")) process.exit(92);
  state.databases.push({ uuid: "${DB_ID}", name: "dubtitlerr-share" });
  state.creates += 1;
  save();
  done();
}
if (command === "d1 execute dubtitlerr-share --remote --file=schema.sql -y") {
  if (!config().includes('database_id = "${DB_ID}"')) process.exit(93);
  done();
}
if (command === "deploy") {
  state.deploys.push({
    paused: /^PAUSED = "(\\w+)"/m.exec(config())[1],
    route: /^pattern = "share\\.dubtitlerr\\.com"\\ncustom_domain = true$/m.test(config()),
  });
  state.deployed = true;
  save();
  if (state.failUnpause && state.deploys.at(-1).paused === "false") process.exit(1);
  done();
}
if (command === "secret list --format json") {
  if (!state.deployed) process.exit(94);
  console.log(JSON.stringify(Object.keys(state.secrets).map((name) => ({ name, type: "secret_text" }))));
  done();
}
if (args[0] === "secret" && args[1] === "put" && args.length === 3) {
  state.secrets[args[2]] = fs.readFileSync(0, "utf8");
  state.puts.push([args[2], state.secrets[args[2]]]);
  save();
  done();
}
console.error("stub: unknown command " + command);
process.exit(95);
`;

function project(initial = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "share-deploy-"));
  made.push(root);
  const repo = path.join(root, "repo");
  const worker = path.join(repo, "worker-share");
  const bin = path.join(root, "bin");
  const home = path.join(root, "home");
  for (const dir of [worker, bin, home]) fs.mkdirSync(dir, { recursive: true });
  for (const name of ["share-deploy.sh", "wrangler.toml", "schema.sql"]) {
    fs.copyFileSync(path.join(source, name), path.join(worker, name));
  }
  // The committed file may already carry real values once the script has run.
  const toml = path.join(worker, "wrangler.toml");
  fs.writeFileSync(
    toml,
    fs
      .readFileSync(toml, "utf8")
      .replace(/^database_id = .*$/m, `database_id = "${PLACEHOLDER}"`)
      .replace(/^PAUSED = .*$/m, 'PAUSED = "true"')
      .replace(/\n\[\[routes\]\]\npattern = .*\ncustom_domain = true\n/, ""),
  );
  for (const name of ["npm", "npx"])
    fs.writeFileSync(path.join(bin, name), STUB, { mode: 0o755 });
  const stateFile = path.join(root, "state.json");
  const write = (state) => fs.writeFileSync(stateFile, JSON.stringify(state));
  write({
    calls: [],
    databases: [],
    creates: 0,
    deploys: [],
    deployed: false,
    secrets: {},
    puts: [],
    ...initial,
  });

  const keyFile = path.join(home, ".config", "dubtitlerr-share", "job-key");
  const p = {
    repo,
    worker,
    keyFile,
    output: "",
    state: () => JSON.parse(fs.readFileSync(stateFile, "utf8")),
    change: (more) => write({ ...p.state(), ...more }),
    toml: () => fs.readFileSync(toml, "utf8"),
    run(input = "", env = {}) {
      const result = spawnSync("bash", [path.join(worker, "share-deploy.sh")], {
        input,
        encoding: "utf8",
        cwd: root,
        env: {
          PATH: `${bin}:${process.env.PATH}`,
          HOME: home,
          STUB_STATE: stateFile,
          ...env,
        },
      });
      result.all = result.stdout + result.stderr;
      p.output += result.all;
      return result;
    },
  };
  return p;
}

const puts = (p) => p.state().puts.map(([name]) => name);
const readKey = (p) => fs.readFileSync(p.keyFile, "utf8");

// No secret the stand-in ever received is in the output, a command line or the repo.
function assertNoLeak(p) {
  const state = p.state();
  const values = state.puts.map(([, value]) => value);
  if (fs.existsSync(p.keyFile)) values.push(readKey(p));
  const files = fs
    .readdirSync(p.repo, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8"),
    );
  for (const value of values) {
    assert.match(value, /^[0-9a-f]{64}$/);
    for (const text of [p.output, JSON.stringify(state.calls), ...files]) {
      assert.ok(!text.includes(value), "a secret value leaked");
    }
  }
}

test("a clean run sets everything up and leaves intake paused without a yes", () => {
  const p = project();
  const result = p.run("");
  assert.equal(result.status, 0, result.all);
  const state = p.state();
  assert.equal(state.creates, 1);
  assert.deepEqual(state.deploys, [{ paused: "true", route: true }]);
  assert.deepEqual(puts(p), ["SUBMIT_JOB_KEY", "SUBMIT_IP_SALT"]);
  assert.notEqual(state.secrets.SUBMIT_JOB_KEY, state.secrets.SUBMIT_IP_SALT);
  assert.equal(readKey(p), state.secrets.SUBMIT_JOB_KEY);
  assert.equal(fs.statSync(p.keyFile).mode & 0o777, 0o600);
  assert.ok(!fs.existsSync(`${p.keyFile}.pending`));
  assert.ok(result.all.includes(p.keyFile));
  assert.ok(p.toml().includes(`database_id = "${DB_ID}"`));
  assert.match(p.toml(), /^PAUSED = "true"$/m);
  assert.match(result.all, /still paused/);
  assertNoLeak(p);
});

test("a yes unpauses, deploys again and says how to measure CPU time", () => {
  const p = project();
  const result = p.run("yes\n");
  assert.equal(result.status, 0, result.all);
  assert.deepEqual(
    p.state().deploys.map((d) => d.paused),
    ["true", "false"],
  );
  assert.match(p.toml(), /^PAUSED = "false"$/m);
  assert.match(result.all, /CPU/);
  assert.match(result.all, /10 ms/);
  assert.match(result.all, /1 MiB/);
  assert.match(result.all, /-X DELETE/);
  assertNoLeak(p);
});

test("a second run creates nothing twice, rotates nothing and announces the pause", () => {
  const p = project();
  p.run("yes\n");
  const before = p.state();
  const toml = p.toml();
  const result = p.run("yes\n");
  assert.equal(result.status, 0, result.all);
  assert.equal(p.state().creates, 1);
  assert.deepEqual(p.state().puts, before.puts);
  assert.equal(p.toml(), toml);
  assert.equal(p.toml().match(/\[\[routes\]\]/g).length, 1);
  assert.match(result.all, /intake is unpaused in wrangler\.toml/i);
  assert.match(result.all, /SUBMIT_JOB_KEY.*not changed/);
  assert.match(result.all, /SUBMIT_IP_SALT.*not changed/);
  assertNoLeak(p);
});

for (const step of [
  "whoami",
  "d1 list",
  "d1 create",
  "d1 execute",
  "deploy",
  "secret list",
  "secret put SUBMIT_JOB_KEY",
  "secret put SUBMIT_IP_SALT",
]) {
  for (const how of ["fail", "failAfter"]) {
    test(`a run after "${step}" (${how}) finishes the job once`, () => {
      const p = project({ [how]: step });
      assert.notEqual(p.run("").status, 0);
      p.change({ [how]: null });
      const result = p.run("");
      assert.equal(result.status, 0, result.all);
      const state = p.state();
      assert.equal(state.creates, 1);
      assert.equal(readKey(p), state.secrets.SUBMIT_JOB_KEY);
      assert.ok(state.secrets.SUBMIT_IP_SALT);
      // A value sent twice is the same value: nothing is rotated.
      assert.equal(new Set(state.puts.map(String)).size, 2);
      assert.equal(p.toml().match(/\[\[routes\]\]/g).length, 1);
      assertNoLeak(p);
    });
  }
}

test("a database list that fails or cannot be read creates nothing", () => {
  for (const broken of [
    { fail: "d1 list" },
    { listOutput: "oops" },
    { listOutput: "{}" },
  ]) {
    const p = project(broken);
    assert.notEqual(p.run("").status, 0);
    assert.equal(p.state().creates, 0);
    assert.equal(p.state().deploys.length, 0);
  }
});

test("a real id in wrangler.toml and no such database creates nothing", () => {
  const p = project();
  const toml = path.join(p.worker, "wrangler.toml");
  fs.writeFileSync(toml, p.toml().replace(PLACEHOLDER, DB_ID));
  const result = p.run("");
  assert.notEqual(result.status, 0);
  assert.equal(p.state().creates, 0);
  assert.equal(p.state().deploys.length, 0);
  assert.match(result.all, /wrong account/);
});

test("the CPU test body is 1 MiB, an object, and new on every send", () => {
  const p = project();
  const result = p.run("yes\n");
  const program = /node -e '([^']+)' \|/.exec(result.stdout)[1];
  const make = () => spawnSync(process.execPath, ["-e", program]).stdout;
  const first = make();
  assert.equal(first.length, 1048576);
  assert.equal(first.subarray(0, 1).toString(), "{");
  assert.equal(first.subarray(-1).toString(), "}");
  assert.ok(first.includes('\\"'));
  spawnSync("sleep", ["0.01"]);
  assert.ok(!first.equals(make()));
});

test("wrangler.toml stays readable after its edits", () => {
  const p = project();
  p.run("yes\n");
  const mode = fs.statSync(path.join(p.worker, "wrangler.toml")).mode;
  assert.equal(mode & 0o777, 0o644);
});

test("an existing database is used, and another account's id is not overwritten", () => {
  const existing = project({
    databases: [{ uuid: DB_ID, name: "dubtitlerr-share" }],
  });
  assert.equal(existing.run("").status, 0);
  assert.equal(existing.state().creates, 0);

  const other = project({
    databases: [
      {
        uuid: "99999999-0000-0000-0000-000000000000",
        name: "dubtitlerr-share",
      },
    ],
  });
  const toml = path.join(other.worker, "wrangler.toml");
  fs.writeFileSync(toml, other.toml().replace(PLACEHOLDER, DB_ID));
  const result = other.run("");
  assert.notEqual(result.status, 0);
  assert.ok(other.toml().includes(DB_ID));
  assert.equal(other.state().deploys.length, 0);
});

test("a job key file without a key on the Worker is uploaded, not replaced", () => {
  const p = project();
  p.run("");
  const key = readKey(p);
  const secrets = p.state().secrets;
  delete secrets.SUBMIT_JOB_KEY;
  p.change({ secrets });
  const result = p.run("");
  assert.equal(result.status, 0, result.all);
  assert.equal(p.state().secrets.SUBMIT_JOB_KEY, key);
  assert.equal(readKey(p), key);
  assertNoLeak(p);
});

test("a key on the Worker with no file is rotated only on a yes, and says so", () => {
  const p = project();
  p.run("");
  const old = p.state().secrets.SUBMIT_JOB_KEY;
  const salt = p.state().secrets.SUBMIT_IP_SALT;
  fs.rmSync(p.keyFile);

  const no = p.run("");
  assert.equal(no.status, 0, no.all);
  assert.equal(p.state().secrets.SUBMIT_JOB_KEY, old);
  assert.ok(!fs.existsSync(p.keyFile));
  assert.match(no.all, /Replace it/);

  const yes = p.run("yes\n");
  assert.equal(yes.status, 0, yes.all);
  assert.notEqual(p.state().secrets.SUBMIT_JOB_KEY, old);
  assert.equal(readKey(p), p.state().secrets.SUBMIT_JOB_KEY);
  assert.equal(p.state().secrets.SUBMIT_IP_SALT, salt);
  assert.match(yes.all, /new SUBMIT_JOB_KEY/);
  assertNoLeak(p);
});

test("a damaged key file stops the run before anything is uploaded", () => {
  const p = project();
  fs.mkdirSync(path.dirname(p.keyFile), { recursive: true });
  fs.writeFileSync(p.keyFile, "");
  assert.notEqual(p.run("").status, 0);
  assert.deepEqual(puts(p), []);
});

test("a key file inside the repository is refused", () => {
  const p = project();
  const result = p.run("", { XDG_CONFIG_HOME: path.join(p.repo, "config") });
  assert.notEqual(result.status, 0);
  assert.deepEqual(puts(p), []);
  assert.ok(
    !fs.existsSync(path.join(p.repo, "config", "dubtitlerr-share", "job-key")),
  );
});

test("a failed unpause deploy puts the file back to paused and says to run again", () => {
  const p = project({ failUnpause: true });
  const result = p.run("yes\n");
  assert.notEqual(result.status, 0);
  assert.match(p.toml(), /^PAUSED = "true"$/m);
  assert.match(result.all, /may or may not be paused/);
  assertNoLeak(p);
});

test("a shell trace or Wrangler debug setting does not expose a secret", () => {
  const p = project();
  const result = p.run("", {
    SHELLOPTS: "xtrace",
    WRANGLER_LOG: "debug",
    WRANGLER_LOG_SANITIZE: "false",
  });
  assert.equal(result.status, 0, result.all);
  assertNoLeak(p);
});
