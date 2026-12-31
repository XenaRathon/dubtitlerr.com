# chore(share): prepare the intake Worker for deployment

Status: open
Created: 2026-12-31
Type: code
Assigned: coder (dubtitlerr-coder4), reviewer: (dubtitlerr-reviewer), critic: (dubtitlerr-critic)
Owns: worker-share/, a new share-deploy.sh, .procoder/todo/
Review: full
Route: liaison

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-intake, branch feat/share-intake (local). The user approved switching the intake on at https://share.dubtitlerr.com with the limits in worker-share/README.md. First merge origin/main (it now has the lockfile fix) and run the Worker tests. Then add worker-share/share-deploy.sh, which the user runs in her own terminal (she has the Cloudflare login; you do not): follow the README "Setup before deploying" steps, safe to run again after a failure; create the database only if missing and write its id into wrangler.toml; add the share.dubtitlerr.com custom-domain route; set SUBMIT_JOB_KEY and SUBMIT_IP_SALT from fresh random values without printing them to logs, saving the job key to a 0600 file outside the repo whose path it prints; deploy with intake paused; then ask before unpausing, and say how to measure the CPU time the README asks about. No real network calls from you: test the script with a stub npx/wrangler on PATH. No push, no deploy.

## Acceptance criteria

- [ ] origin/main is merged and the Worker tests pass.
- [ ] With a stubbed wrangler the script runs end to end, and a second run creates nothing twice and rotates no secret without saying so.
- [ ] No secret value appears in the script's output or in git.

## Evidence
