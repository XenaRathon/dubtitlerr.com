# chore(share): prepare the intake Worker for deployment

Status: closed 2026-12-31
Created: 2026-12-31
Type: code
Assigned: coder (dubtitlerr-coder4), reviewer: (dubtitlerr-reviewer), critic: (dubtitlerr-critic)
Owns: worker-share/, a new share-deploy.sh, .procoder/todo/
Review: full
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-intake, branch feat/share-intake (local). The user approved switching the intake on at https://share.dubtitlerr.com with the limits in worker-share/README.md. First merge origin/main (it now has the lockfile fix) and run the Worker tests. Then add worker-share/share-deploy.sh, which the user runs in her own terminal (she has the Cloudflare login; you do not): follow the README "Setup before deploying" steps, safe to run again after a failure; create the database only if missing and write its id into wrangler.toml; add the share.dubtitlerr.com custom-domain route; set SUBMIT_JOB_KEY and SUBMIT_IP_SALT from fresh random values without printing them to logs, saving the job key to a 0600 file outside the repo whose path it prints; deploy with intake paused; then ask before unpausing, and say how to measure the CPU time the README asks about. No real network calls from you: test the script with a stub npx/wrangler on PATH. No push, no deploy.

## Acceptance criteria

- [x] origin/main is merged and the Worker tests pass.
- [x] With a stubbed wrangler the script runs end to end, and a second run creates nothing twice and rotates no secret without saying so.
- [x] No secret value appears in the script's output or in git.

## Evidence

<!-- close-gate:begin sha256=78ed2bc201fcf9d3f39667247fa13ef5b44c6815748358ef3b08d35804fba123 -->

Head: 7afc258e0e933d83b7dce04ceeb080a26946825b
Criteria sha256: 5c92f7d6ffdfcff62b718e1771f623a597bac099b09be4ec7e3e15d6e45ea067

- reviewer: dubtitlerr-reviewer; review_sha 9e47eff2598c1a9fb827eeaa53e9eca247b30b60; verdict PASS; file /home/xena/work/dubtitlerr/.team/reviews/20261231-intake-deploy/reviewer-9e47eff.json; findings: 0 blocker, 0 should-fix, 0 nit, 0 info
- critic: dubtitlerr-critic; review_sha 9e47eff2598c1a9fb827eeaa53e9eca247b30b60; verdict PASS; file /home/xena/work/dubtitlerr/.team/reviews/20261231-intake-deploy/critic-9e47eff.json; findings: 0 blocker, 0 should-fix, 3 nit, 0 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (site repo has no CI)
<!-- close-gate:end -->

## Result

All three criteria are met against stand-ins for npm, npx and Wrangler. The script has never run against real Cloudflare. Nothing pushed or deployed.

### Changed

- `worker-share/share-deploy.sh` (new): the README setup steps, safe to run again; deploys paused, asks before unpausing, prints how to measure CPU time.
- `worker-share/test/share-deploy.test.js` (new): the script against a stateful stub, including a failure at each step.
- `worker-share/test/hardening.test.js`: the "committed config is paused" test now allows `PAUSED = "false"` once a route is in the file (see Escalations).
- `worker-share/README.md`, `worker-share/wrangler.toml`: point at the script; reword two statements that stop being true after a run.

### Evidence

- origin/main merged (`7f321ef`), verified: before the script, `npm test` gave 64 pass, 0 fail. After the change: 94 pass, 0 fail.
- End to end and second run, verified by `node --test test/share-deploy.test.js`: "a clean run ...", "a second run creates nothing twice ...", "a run after ... finishes the job once" (8 steps, each failing before and after its effect), "a key on the Worker with no file ...".
- Secrets, verified: the tests check that no value the stub received appears in the output, in any command line or in the repo copy, also with `SHELLOPTS=xtrace` and `WRANGLER_LOG=debug`; `git log -p origin/main..HEAD -- worker-share | rg -c '[0-9a-f]{64}'` finds nothing.
- `shellcheck share-deploy.sh` is silent; `procoder check`: 0 blocking.
- Read in Wrangler 4.177.0's `cli.js`: `deploy` exits non-zero when a custom domain is skipped; it takes over a conflicting DNS record without asking when stdout is not a terminal, so run the script without piping its output.

### Unverified

- Real Cloudflare behaviour, including `wrangler` output on her account.
- The dashboard location printed for CPU time (Workers & Pages, the Worker, Metrics): the docs search did not return the Workers Metrics page.

### Escalations

- The pause test is looser: before, it forbade committing an unpaused config; now it does so only until the route is there. Without this, committing what the script writes after a "yes" breaks `npm test`.
- Running the script again pauses a live intake until she answers yes, as the task asks ("deploy with intake paused; then ask").
- If her login has several Cloudflare accounts, she must set `CLOUDFLARE_ACCOUNT_ID`; the script's error says so.
- `procoder check` notes a question waiting in `.procoder/ask/QA.md`; this checkout has no such file and I did not write one.

## Review

9e47eff reviewer @ dubtitlerr-reviewer: PASS, verdict file reviews/20261231-intake-deploy/reviewer-9e47eff.json
criteria 3/3 met

9e47eff critic @ dubtitlerr-critic: PASS, verdict file reviews/20261231-intake-deploy/critic-9e47eff.json
criteria 3/3 met

1. [N1] `worker-share/share-deploy.sh:205` — nit: The CPU-measurement node snippet produces invalid JSON ({<ts>:\"a\" \"a\" ...}, verified with JSON.parse). worker-share/src/index.js:194-201 deliberately checks only outermost '{...}' and no NUL bytes so the Worker still accepts and stores it, but strict JSON parsing in the Worker would break the test command.
2. [N2] `worker-share/share-deploy.sh:135` — nit: When PAUSED = "true" in wrangler.toml (including a brand new first deploy), the else branch prints "A live intake is paused by this deploy until you confirm below." That wording is misleading on a first deploy.
3. [N3] `worker-share/share-deploy.sh:39` — nit: The key-file validation loop checks [[ -e $file ]] and runs cat before chmod 600, which would follow a symlink or block on a FIFO (low risk under operator-owned 0700 $XDG_CONFIG_HOME/dubtitlerr-share). Prefer [[ -f $file && ! -L $file ]].
