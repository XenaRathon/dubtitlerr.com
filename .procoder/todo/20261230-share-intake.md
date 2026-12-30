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
