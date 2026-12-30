# feat(worker): submission intake for shared subtitles (local only)

Status: open
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder4), reviewer: (dubtitlerr-reviewer), critic: (dubtitlerr-critic)
Owns: worker-share/, .procoder/todo/
Review: full
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-intake, branch feat/share-intake (website repo; the existing bug-report relay in worker/ stays untouched). Build the intake Worker of DubTitlerr #223 from /home/xena/work/dubtitlerr/.team/research/submission-service-design.md, test first, mirroring the layout and tooling of worker/: POST /v1/submissions (envelope, body cap, stored unparsed in D1), GET /v1/submissions/{id}, POST /v1/takedown, the rate limits, the job's key-protected queue endpoints, a pause flag; the D1 schema. The checks do NOT run in the Worker. No deploy, no hostname, no real secrets, no auto-deploy hook; secret names only. A README listing what the user must set up to deploy.

## Acceptance criteria

- [ ] Tests cover limits, size cap, job-key auth, status lifecycle, takedown privacy.
- [ ] `procoder check` has no blocking finding.

## Evidence

## Result

The intake Worker is built in `worker-share/` and committed; not pushed or deployed. **One criterion is not met:** `procoder check` still reports one blocking finding, outside `Owns:` (escalation 1).

### What changed

- `worker-share/src/index.js`: submissions, status, takedown, job queue, limits, pause, daily cleanup.
- `worker-share/schema.sql`: the D1 tables and indexes.
- `worker-share/test/`: 32 tests over the real schema in Node's SQLite.
- `worker-share/wrangler.toml`: no route, no `workers.dev` address, placeholder database id, secret names only in the README.
- `worker-share/README.md`: routes, limits, and what the user sets up to deploy.
- `worker-share/package.json`, `package-lock.json`, `.gitignore`. `worker/` is untouched.

### Checks

- Red: with a stub Worker and empty schema, all 32 tests failed. Green after: `npm test` in `worker-share/`, 32 pass, 0 fail. The tests were written together and the Worker in one pass, not one behaviour at a time.
- Criterion 1: size cap and limits in `test/submissions.test.js`, job key and status lifecycle in `test/queue.test.js`, takedown privacy in `test/takedown.test.js`.
- Criterion 2: **not met.** `procoder check` with the changes uncommitted: 8 clean, 0 unformatted, 5 hygiene findings, 1 blocking (`package-lock.json`, `domutils 3.2.2`). That file is the site's and is unchanged from `origin/main`.
- `worker/` tests: 36 pass, 0 fail.
- Local D1 (`wrangler d1 execute --local`, `wrangler dev`, made-up secrets): 1 MiB accepted and its body read back byte for byte, one byte more 413, resend returned the same id, repeated result 200 and conflicting one 409, 6th takedown 429, cleanup cron ran, burst limit 429 after 10.

### Escalations

1. **Blocking gate finding outside `Owns:`:** the site's `package-lock.json` pins `domutils 3.2.2`, which has known vulnerabilities (max 7.5). Needs its own task or a waiver.
2. **Unverified:** Worker CPU time for a 1 MiB submission on Cloudflare (free plan: 10 ms). Measure before go-live.
3. **Choices to confirm:**
   - Pause blocks takedown requests too, following "stops everything". Keeping takedowns open is the alternative.
   - `/v1/takedown` accepts requests with no `Origin` ("anyone can send"); another website's origin is refused.
   - The body is not parsed, so the envelope is not validated here and `kind` is empty until the job sets it.
   - Burst limit is 10 a minute. The 30-day and 90-day retention periods are proposed values.
   - A takedown's free-text `reason` is kept after cleanup and may itself hold contact details. Clearing it at 90 days too is the alternative.
4. **Possible hardening, not built:** per-address limits count each IPv6 address separately, so one network can rotate addresses up to the 1,000-a-day total.
5. **Storage can fill up:** a free-plan D1 database is capped at 500 MB (Cloudflare D1 limits docs), and the limits allow about 1 GB of submissions a day. A full database also refuses takedowns. The job should delete each body after publishing; a cap on total stored bytes is a possible follow-up, not built.
6. **For the job's task:** `GET /v1/queue/takedowns?state=notified` shows only the oldest 50 until some are closed.
