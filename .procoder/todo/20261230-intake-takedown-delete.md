# feat(worker): let the job find and delete queued submissions for a removed episode

Status: open
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder4), reviewer: (dubtitlerr-reviewer), critic: (dubtitlerr-critic)
Owns: worker-share/, .procoder/todo/
Review: full
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-intake, branch feat/share-intake; this task's diff starts at the current head. The design (/home/xena/work/dubtitlerr/.team/research/submission-service-design.md, takedown and rollback) says a takedown deletes matching queued bodies. The job cannot: the Worker stores submission text unparsed and has no route that lists queued submissions. Add the smallest job-key-protected way for the job (tools/submission_job.py, read it in /home/xena/work/dubtitlerr/DubTitlerr-job; do not edit it here) to find every still-stored submission body for a given episode and delete it, within D1 free-plan row and size limits. Document the route's contract in worker-share/README.md, since the job change follows in its own task. No deploy, no push.

## Acceptance criteria

- [ ] Tests: the job can reach every stored body (past one page) and delete the matching ones; other submissions are untouched; the route refuses without the job key.
- [ ] `procoder check` has no blocking finding in worker-share and the tests pass.

## Evidence

## Result

The job can now list every submission whose text is still held, read each one and delete the matches. All 64 `worker-share` tests pass and `procoder check` on the changed files has no blocking finding. Commit `20261230-intake-takedown-delete: list stored submissions for a purge`; not pushed or deployed.

### What changed

- `worker-share/src/index.js`: `GET /v1/queue/stored?after=<cursor>`, job key required, 50 `{id, received_at}` a page, no text. Read and delete use the existing `/v1/queue/{id}/body` routes. No matching in the Worker, which does not parse bodies.
- `worker-share/schema.sql`: partial index `submissions_stored_by_time`, so a page is read from the index without opening a body.
- `worker-share/README.md`: the route and the job's purge procedure (match `payload.episode_key` after NFC and case folding; report bodies it cannot judge; a failed read means incomplete).
- `worker-share/test/stored.test.js` (new), and one line in `test/submissions.test.js` for the pause.

### Evidence

- Red first: `node --test test/*.test.js` before the change: 59 pass, 5 fail, each with 404 for the missing route. The key test passed already, since every `/v1/queue/` path checks the key first.
- Criterion 1, `npm test` in `worker-share`: 64 pass, 0 fail. `stored.test.js` walks three pages of rows in all four states, deleting during the walk; other rows are unchanged; missing, empty and wrong key give 401. The matching in that test stands in for the job.
- Criterion 2, after the review fix: `procoder check --paths-from` the changed `worker-share` files: 4 clean, 0 unformatted, 7 hygiene findings, 0 blocking, exit 0. `npm test`: 64 pass. `~/work/.team/bin/lint-scripts`: no changed script to lint.
- Unverified: nothing was run against a real D1. The query plan was checked in Node's SQLite, and free-plan read counts were not measured.

### Escalations

1. **Review finding fixed (`gate-blocking-ai-attribution-007f9ca`):** removed the trailer line from that commit's message. The branch was on no remote, so nothing was force-pushed. Commit hashes changed, trees did not: `007f9ca` is now `f032d14`, this task's start `c83bae1` is now `ab7dd71`, and the reviewed head `e6d754a` is now `41f941a`.
2. **A purge needs intake unpaused.** Reading text answers 503 while `PAUSED` is not `"false"`, and the new list does the same. Carrying out a takedown while paused therefore means reopening public intake (`PAUSED` starts as `"true"`). The README used to say takedown handling still works while paused; it now states the limit. Alternative: let the list and the body read answer while paused, which changes the tested pause behaviour. That is the user's choice.
3. **For the job task:** `tools/submission_job.py` `remove` does not yet walk this list. It should purge before it closes the takedown request, and leave the request open if the purge is incomplete. Glossary submissions have no episode key and are left alone by design.

## Review

e6d754a reviewer @ dubtitlerr-reviewer: REJECT, verdict file reviews/20261230-intake-takedown-delete/reviewer-e6d754a.json
criteria 1/2 met; not met: 2 (Tests pass (worker-share npm test: 64 pass, 0 fail), but procoder check has one blocking finding. `review-run --summary dubtitlerr.com-intake procoder check --paths-from /tmp/changed-intake-ws-e6d754a.txt` (the 5 changed worker-share files only) exits 1: 'procoder gate: 4 clean, 0 unformatted, 0 unchecked, 1 out of scope, 8 hygiene finding(s) (1 blocking)'. The blocking line is: commit 007f9ca ('20261230-share-intake: override miniflare's ws to patched 8.x') carries a Co-Authored-By AI-attribution line crediting Claude (full trailer text omitted here). Adding the task file to --paths-from gives the same 1 blocking finding. Plain `review-run dubtitlerr.com-intake procoder check` on the clean tree exits 0 only because it reports 'no changed files' and checks nothing (log /tmp/review-run.NrGvZz). The coder's Result itself concedes the second criterion is not met for the whole gate. Until that trailer is cleared the gate has a blocking finding; the branch is local ([origin/main: ahead 17]) so clearing the older local commit's message does not need a force-push to origin.)

1. [gate-blocking-ai-attribution-007f9ca] `commit 007f9ca` — blocker: procoder check over the changed worker-share files exits 1 with 1 BLOCKING finding: commit 007f9ca ('20261230-share-intake: override miniflare's ws to patched 8.x') carries a Co-Authored-By AI-attribution line crediting Claude (full trailer text omitted here). Failure scenario: the task's second criterion (procoder check has no blocking finding) cannot be met and close-gate will refuse the task while this finding stands; the same trailer also blocks the branch's commit gate when the PR is prepared. The trailer is in an older unpushed commit on feat/share-intake ([origin/main: ahead 17]), so rewrite the local commit message (procoder suggests git rebase -i 007f9ca^) rather than force-pushing; if the host re-adds the trailer on new commits, turn that off at its source per procoder's portability doc.

f23951f reviewer @ dubtitlerr-reviewer: PASS, verdict file reviews/20261230-intake-takedown-delete/reviewer-f23951f.json
criteria 2/2 met

f23951f critic @ dubtitlerr-critic: PASS, verdict file reviews/20261230-intake-takedown-delete/critic-f23951f.json
criteria 2/2 met
1. [I1] `worker-share/src/index.js:418` — info: Verified non-findings: (a) auth runs before pause and before routing, exposing no IDs or bodies without Bearer SUBMIT_JOB_KEY; (b) listStored is strictly read-only and returns only {id, received_at} (no body, ip_hash, body_sha256, state, kind, reasons, or pr_url); (c) DELETE /v1/queue/stored returns 405 and DELETE /v1/queue/notanid/body returns 404; (d) body_bytes > 0 matches body IS NOT NULL for all Worker-written rows (minimum accepted '{}' stores body_bytes=2, and schema has never been deployed); (e) EXPLAIN QUERY PLAN confirms COVERING INDEX submissions_stored_by_time ((received_at,id)>(?,?)); (f) requiring PAUSED='false' to purge via listStored/getBody is documented in README and already escalated by the coder as a user choice; (g) no Co-Authored-By trailer remains in origin/main..HEAD.
