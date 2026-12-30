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

The critic's C1 to C6 are fixed and committed; nothing is pushed or deployed. **Criterion 2 is still not met:** the gate on the lockfiles has two blocking findings, both outside `Owns:` (escalation 1). The `ws` finding in `worker-share/` is fixed.

### What changed (all in `worker-share/`)

- `src/index.js`: the fixes below.
- `package.json`, `package-lock.json`: override miniflare's `ws` to `^8.23.2` (locks 8.23.4), the same override as `worker/` on `chore/lockfile-finding`.
- `schema.sql`: `body_bytes`, nullable `ip_hash`, indexes for the caps, cleanup and paging.
- `wrangler.toml`: `PAUSED = "true"`.
- `README.md`: limits, caps, cursor, retention, unpause step.
- `test/`: new `network`, `storage`, `paging` and `hardening` tests; the retention test now expects a day, and the daily-limit test finishes its rows first so the open-row cap does not bind.

### Findings

- **C1:** limits, resends and the burst key use the IPv4 address or the IPv6 /64. Takedowns: 5 an hour and 20 a day per network, 100 a day over all (429). `test/network.test.js`.
- **C2:** submission text capped at 200 MiB, open submissions at 1,000, open takedowns at 1,000 (507 `Intake is full`). Takedowns still work when submissions are full. Refused text is kept 1 day instead of 30. A network over its own limit is refused before any count of all rows. `test/storage.test.js`.
- **C3:** `GET /v1/queue/takedowns` returns `next`; `after=<next>` gives the following page; a malformed cursor is 400. `test/paging.test.js`.
- **C4:** the buffer is sized to what arrived and the bytes read are hashed directly. The effect on Worker CPU time is unmeasured.
- **C5:** the key is accepted only after `Bearer `.
- **C6:** address hashes of finished submissions are cleared after a day; intake starts paused; a repeated result with another `kind` is 409; cleanup uses a `(state, updated_at)` index. `test/hardening.test.js`.

### Evidence

- Each finding's tests failed before its change and pass after. The C4 "not encoded a second time" test was corrected after the implementation (`Request` was encoding the test's string itself), then run against the previous `index.js`, where it failed.
- `npm test`: `worker-share/` 59 pass, 0 fail; `worker/` 36 pass, 0 fail.
- Local D1 with made-up secrets: schema applied; 1 MiB accepted and read back identical; one byte more 413; 6th takedown 429. An earlier run, before the last commit, also covered the cursor request, a bare key (401) and the cron.
- `procoder check --paths-from` over every file changed from `origin/main`, run before the `ws` override: 13 clean, 0 unformatted; it reported `package-lock.json` (`domutils 3.2.2`) as blocking.
- `ws` override: `procoder check --paths-from` on `worker-share/package-lock.json` listed `ws 8.23.1` there as BLOCKING before and not after. `npm ls ws` shows 8.23.4; `npm ci` then `npm test` in `worker-share/`: 59 pass, 0 fail. The after run still exits 1: `package-lock.json` (`domutils 3.2.2`) and `worker/package-lock.json` (`ws 8.23.1`) are BLOCKING.

### Escalations

1. **Blocking gate findings outside `Owns:`:** the root `package-lock.json` pins `domutils 3.2.2`, and `worker/package-lock.json` pins `ws 8.23.1` on this branch. This branch changes neither. `chore/lockfile-finding` carries the `worker/` override; merging it and then updating this branch should clear that one.
2. **Values to confirm:** 200 MiB of text, 1,000 open submissions, 1,000 open takedowns, 20 and 100 takedowns a day, refused text kept 1 day.
3. **Added beyond the findings:** records of refused submissions are deleted after 90 days (their status link then answers 404), so rows do not grow without end.
4. **Rows read (estimate, unmeasured):** the free plan allows 5 million a day. With the intake near its caps, a request from a network under its own limit that is refused may read about 3,000 rows, so under 2,000 such requests could use up the day, takedowns included. Refused requests do not count toward the hour and day limits; only the burst limit slows them. A one-row totals table would fix this; not built.
5. **Known limits:** open submissions never expire, so abandoned `waiting_second_install` ones keep their place until the job clears them. One network can fill a large share of the 200 MiB. A flood from many networks can use up the 100 daily takedowns and block a genuine one.
6. **Growth not capped:** closed takedowns are never deleted (up to 16 KiB each, at most 100 a day), and published records stay.
7. **Unverified:** Worker CPU time for a 1 MiB submission (free plan: 10 ms). The README says to measure it before giving out the hostname.
8. **Earlier choices still open:** pause blocks takedowns too; `/v1/takedown` accepts requests with no `Origin`; the body is not parsed; the takedown `reason` is kept after cleanup.
9. **For the job's task:** delete each body after publishing (it counts against the cap until then).
