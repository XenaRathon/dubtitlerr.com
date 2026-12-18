# feat: feedback relay Worker (form -> GitHub issue, no visitor GitHub account)

Status: open
Created: 2026-12-18
Type: code
Review: single
Assigned: coder (pi) - free seat, Worker is small JS
Reason: the maintainer's design has visitors report problems on dubtitlerr.com without touching GitHub; a Cloudflare Worker at api.dubtitlerr.com/report files the issue. Her spec and starting script are in worker/SETUP-from-user.md.
Owns: worker/ (new), .procoder/todo/20261218-feedback-worker.md (Result only)
Checkout: worktree /home/xena/work/code/dubtitlerr.com-worker, branch `feat/feedback-worker`, from origin/main fa93753

## Description

Build the Worker from worker/SETUP-from-user.md as a deployable project in worker/: `worker/src/index.js` (her script as the base), `worker/wrangler.toml` (name dubtitlerr-feedback, custom domain api.dubtitlerr.com, route /report), `worker/package.json` with wrangler as a dev dependency, tests, and `worker/README.md` (deploy steps; secrets named only, never values). Keep her behaviour (category -> repo map, field handling, CORS for dubtitlerr.com, 201 with issue_number) and add hardening:
1. Accept POST only on /report; anything else 404/405.
2. Spam: a honeypot field (reject quietly if filled), a per-IP rate limit (use Cloudflare's Workers rate limiting binding if available on the free plan, per current docs via `npx ctx7@latest`; else document the fallback), and a body size cap before parsing.
3. Don't return GitHub's error text to the browser (log it, return a generic 502).
4. Neutralise markdown/mentions in user fields (no @mention pings, no HTML injection into the issue).
5. Contact field: the issue is public. Do NOT put the contact value into the issue body by default; leave a clearly named setting (PUBLISH_CONTACT=false) and say in README why. The maintainer decides later.
6. Label: issues get `user-report`; if the label is missing in a repo, the issue must still be created (retry without labels) and the log says so.
Tests (node:test or vitest, offline with a mocked fetch): happy path per category, bad category, missing fields, honeypot, oversized body, GitHub error not leaked, mention neutralised, contact not published. Do not deploy, do not create tokens or call Cloudflare or GitHub.

Gate: worker tests pass; `npm run build` of the site still passes; procoder check. Commit with no AI trailer, don't push. Leave the Evidence section empty.

## Acceptance criteria

- [ ] worker/ holds src/index.js, wrangler.toml, package.json, tests and README; the tests cover every case listed and pass offline.
- [ ] The Worker keeps the maintainer's request/response contract and adds the six hardening items; no secret value appears anywhere.
- [ ] The site build and procoder check pass; diff --stat lists only Owns files.

## Evidence

## Result

