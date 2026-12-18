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

**What changed**

- `worker/src/index.js`: implements the feedback relay from the maintainer's script using `POST /report` only (404 other paths, 405 other methods, OPTIONS preflight), CORS for dubtitlerr.com, 16 KiB streaming body cap before JSON parsing, `honeypot` quiet rejection, Cloudflare `RATE_LIMITER` binding check keyed by `CF-Connecting-IP`, user-field HTML/Markdown/@mention neutralisation, `PUBLISH_CONTACT=false` by default, `user-report` label with logged retry without labels on HTTP 422, and generic 502 responses with upstream GitHub errors logged only server-side.
- `worker/wrangler.toml`: names the Worker `dubtitlerr-feedback`, attaches the custom domain `api.dubtitlerr.com` (the Worker handles `/report`; Custom Domains route all paths to it), sets `PUBLISH_CONTACT = "false"`, and configures the `RATE_LIMITER` binding (5 requests per 60 seconds).
- `worker/package.json` and `worker/package-lock.json`: Node `test` script plus `wrangler` as a dev dependency; the lockfile lets procoder's dependency check run.
- `worker/test/worker.test.js`: 25 offline `node:test` tests with a mocked `fetch`, covering all three categories, bad category, missing fields, invalid JSON, route/method/CORS handling, honeypot, oversized bodies (stream and Content-Length), GitHub error non-leakage, label fallback, mention/Markdown/HTML neutralisation, contact privacy/opt-in, and per-IP rate limiting.
- `worker/README.md`: deploy steps, secret name `GITHUB_TOKEN` only, request/response contract, hardening behaviour, `PUBLISH_CONTACT` rationale, and the WAF rate-limit fallback.
- `worker/.gitignore`: ignores local dependency, Wrangler and `.dev.vars` files.

**Verification**

- TDD: the first `npm test` failed with `ERR_MODULE_NOT_FOUND` for `worker/src/index.js` before the implementation existed; after implementation the remaining two test failures were corrected and the final run passed 25/25 (exit 0).
- Worker tests: `npm --prefix /home/xena/work/code/dubtitlerr.com-worker/worker test` -> 25 tests, 25 pass, 0 fail.
- Site build: `npm --prefix /home/xena/work/code/dubtitlerr.com-worker run build` -> 8 pages built, `Complete!`, no warnings or errors.
- Gate: `procoder check` in the worktree -> exit 0, 0 blocking; 4 clean, 0 unformatted, 0 unchecked, 4 out of scope, 8 hygiene info (including the pre-existing root `package-lock.json` css-what advisory info). `procoder format` also added its required blank line/indent whitespace in the existing task Description; no wording outside Result changed.
- `wrangler.toml` parsed with Python `tomllib`: `name=dubtitlerr-feedback`, `routes=[{pattern="api.dubtitlerr.com", custom_domain=true}]`, `ratelimits=[{name="RATE_LIMITER", namespace_id="1001", simple={limit=5, period=60}}]`, `vars={PUBLISH_CONTACT="false"}`.
- No personal names, emails, IP literals or secret values were added; the only token string in tests is the placeholder `test-token`.
- Cloudflare docs note: `npx ctx7@latest library` failed with monthly quota exceeded, so current official Cloudflare docs were read directly at `developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/` (markdown export) and `/workers/configuration/routing/custom-domains/`; the current rate-limit page shows `[[ratelimits]]` with `limit({ key })` and does not mark it paid-only. The README documents the WAF rule fallback if the binding is unavailable on an account.
- No deployment, Cloudflare API call, GitHub API call, token creation or push was performed.

**Escalations**

- None blocking. The README leaves the public-contact decision to the maintainer via `PUBLISH_CONTACT="false"` by default.

### Review verdicts

- 5089ebc640b3f8c05a4b8be3a004aedcb83298df reviewer @ coder2: REJECT
