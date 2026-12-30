# feat(worker): let the job find and delete queued submissions for a removed episode

Status: open
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder4), reviewer: (dubtitlerr-reviewer), critic: (dubtitlerr-critic)
Owns: worker-share/, .procoder/todo/
Review: full
Route: liaison

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-intake, branch feat/share-intake; this task's diff starts at the current head. The design (/home/xena/work/dubtitlerr/.team/research/submission-service-design.md, takedown and rollback) says a takedown deletes matching queued bodies. The job cannot: the Worker stores submission text unparsed and has no route that lists queued submissions. Add the smallest job-key-protected way for the job (tools/submission_job.py, read it in /home/xena/work/dubtitlerr/DubTitlerr-job; do not edit it here) to find every still-stored submission body for a given episode and delete it, within D1 free-plan row and size limits. Document the route's contract in worker-share/README.md, since the job change follows in its own task. No deploy, no push.

## Acceptance criteria

- [ ] Tests: the job can reach every stored body (past one page) and delete the matching ones; other submissions are untouched; the route refuses without the job key.
- [ ] `procoder check` has no blocking finding in worker-share and the tests pass.

## Evidence

## Result

The job can now list every submission whose text is still held, read each one and delete the matches. All 64 `worker-share` tests pass. `procoder check` still has one blocking finding, on an older commit (escalation 1), so the second criterion is met for the files but not for the whole gate. Commit `20261230-intake-takedown-delete: list stored submissions for a purge`; not pushed or deployed.

### What changed

- `worker-share/src/index.js`: `GET /v1/queue/stored?after=<cursor>`, job key required, 50 `{id, received_at}` a page, no text. Read and delete use the existing `/v1/queue/{id}/body` routes. No matching in the Worker, which does not parse bodies.
- `worker-share/schema.sql`: partial index `submissions_stored_by_time`, so a page is read from the index without opening a body.
- `worker-share/README.md`: the route and the job's purge procedure (match `payload.episode_key` after NFC and case folding; report bodies it cannot judge; a failed read means incomplete).
- `worker-share/test/stored.test.js` (new), and one line in `test/submissions.test.js` for the pause.

### Evidence

- Red first: `node --test test/*.test.js` before the change: 59 pass, 5 fail, each with 404 for the missing route. The key test passed already, since every `/v1/queue/` path checks the key first.
- Criterion 1, `npm test` in `worker-share`: 64 pass, 0 fail. `stored.test.js` walks three pages of rows in all four states, deleting during the walk; other rows are unchanged; missing, empty and wrong key give 401. The matching in that test stands in for the job.
- Criterion 2, `procoder check` with the change uncommitted: 4 clean, 0 unformatted, 1 blocking (escalation 1). Rerun after the commits, on a clean tree: `no changed files`, exit 0, so that run checked nothing. `~/work/.team/bin/lint-scripts`: no changed script to lint.
- Unverified: nothing was run against a real D1. The query plan was checked in Node's SQLite, and free-plan read counts were not measured.

### Escalations

1. **Gate blocker, older than this task:** commit `007f9ca` carries a `Co-Authored-By` AI trailer, which `procoder check` blocks. Clearing it rewrites branch history, so I left it.
2. **A purge needs intake unpaused.** Reading text answers 503 while `PAUSED` is not `"false"`, and the new list does the same. Carrying out a takedown while paused therefore means reopening public intake (`PAUSED` starts as `"true"`). The README used to say takedown handling still works while paused; it now states the limit. Alternative: let the list and the body read answer while paused, which changes the tested pause behaviour. That is the user's choice.
3. **For the job task:** `tools/submission_job.py` `remove` does not yet walk this list. It should purge before it closes the takedown request, and leave the request open if the purge is incomplete. Glossary submissions have no episode key and are left alone by design.
