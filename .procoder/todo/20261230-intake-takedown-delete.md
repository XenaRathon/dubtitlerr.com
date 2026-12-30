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
