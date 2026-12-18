# feat: feedback relay Worker (form -> GitHub issue, no visitor GitHub account)

Status: closed 2026-12-18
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

- [x] worker/ holds src/index.js, wrangler.toml, package.json, tests and README; the tests cover every case listed and pass offline.
- [x] The Worker keeps the maintainer's request/response contract and adds the six hardening items; no secret value appears anywhere.
- [x] The site build and procoder check pass; diff --stat lists only Owns files.

## Evidence

<!-- close-gate:begin sha256=660caa754947c9276c313f503cccfa5ad42ce66104bfa2b8058d1c4e8f2ab6de -->

Head: 24381a1c12738f8582e2350c9359b1f36f5a7d47
Criteria sha256: c2c99f44f783b526ec0b6e1952ec6dce572c54c5178ae9da2d7ef4e8df8c1ec7

- reviewer: coder2; review_sha 18e6d28f46b8ea95e4bcd94f9c1deb3b69c77b5d; verdict PASS; file /home/xena/work/code/.team/reviews/20261218-feedback-worker/reviewer-18e6d28.json; findings: 0 blocker, 0 should-fix, 0 nit, 0 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (site repo has no CI workflows; worker tests 36/36 and site build run locally by coder, reviewer and lead)
<!-- close-gate:end -->

## Result

**What changed**

- `worker/src/index.js`: implements the feedback relay from the maintainer's script using `POST /report` only (404 other paths, 405 other methods, OPTIONS preflight), enforces the `Origin` allowlist on POST (403 for absent/disallowed) and requires `Content-Type: application/json` (415 otherwise), 16 KiB streaming body cap before JSON parsing, `honeypot` quiet rejection, Cloudflare `RATE_LIMITER` binding check keyed by `CF-Connecting-IP` with fail-closed 503 when the binding is missing/fails unless `RATE_LIMIT_DISABLED="true"`, user-field HTML/Markdown/@mention neutralisation, `PUBLISH_CONTACT=false` by default, `user-report` label with logged retry without labels on HTTP 422, and generic 502 responses with upstream GitHub errors logged only server-side.
- `worker/wrangler.toml`: names the Worker `dubtitlerr-feedback`, attaches the custom domain `api.dubtitlerr.com` (the Worker handles `/report`; Custom Domains route all paths to it), sets `PUBLISH_CONTACT = "false"` and `RATE_LIMIT_DISABLED = "false"`, and configures the `RATE_LIMITER` binding (5 requests per 60 seconds).
- `worker/package.json` and `worker/package-lock.json`: Node `test` script plus `wrangler` as a dev dependency; the lockfile lets procoder's dependency check run.
- `worker/test/worker.test.js`: 36 offline `node:test` tests with a mocked `fetch`, covering all three categories, bad category, missing fields, invalid JSON, route/method/CORS handling, Origin/Content-Type enforcement, honeypot, oversized bodies (stream and Content-Length), GitHub error non-leakage, label fallback, mention/Markdown/HTML neutralisation, contact privacy/opt-in, per-IP rate limiting, and fail-closed/disabled rate-limit behaviour.
- `worker/README.md`: deploy steps, secret name `GITHUB_TOKEN` only, request/response contract, hardening behaviour, Origin-forgery note, `PUBLISH_CONTACT` rationale, and the WAF/fail-closed rate-limit fallback; notes that the maintainer's original design is the base for the contract and categories and points setup at the hardened `src/index.js`.
- `worker/.gitignore`: ignores local dependency, Wrangler and `.dev.vars` files.
- `worker/SETUP-from-user.md`: removed the unhardened prototype script; the maintainer's design is credited in `worker/README.md` and deployment points at the hardened implementation.

**Verification**

- TDD: the first `npm test` failed with `ERR_MODULE_NOT_FOUND` for `worker/src/index.js` before the implementation existed; after implementation the remaining two test failures were corrected. For the review fixes, the new Origin/Content-Type and missing-`RATE_LIMITER` tests were added first and failed (27 pass, 9 fail), then the code was updated and the final run passed 36/36 (exit 0).
- Worker tests: `npm --prefix /home/xena/work/code/dubtitlerr.com-worker/worker test` -> 36 tests, 36 pass, 0 fail.
- Site build: `npm --prefix /home/xena/work/code/dubtitlerr.com-worker run build` -> 8 pages built, `Complete!`, no warnings or errors.
- Gate: `procoder check` in the worktree -> exit 0, 0 blocking; 4 clean, 0 unformatted, 0 unchecked, 4 out of scope, 8 hygiene info (including the pre-existing root `package-lock.json` css-what advisory info). `procoder format` also added its required blank line/indent whitespace in the existing task Description; no wording outside Result changed.
- `wrangler.toml` parsed with Python `tomllib`: `name=dubtitlerr-feedback`, `routes=[{pattern="api.dubtitlerr.com", custom_domain=true}]`, `ratelimits=[{name="RATE_LIMITER", namespace_id="1001", simple={limit=5, period=60}}]`, `vars={PUBLISH_CONTACT="false", RATE_LIMIT_DISABLED="false"}`.
- No personal names, emails, IP literals or secret values were added; the only token string in tests is the placeholder `test-token`.
- Cloudflare docs note: `npx ctx7@latest library` failed with monthly quota exceeded, so current official Cloudflare docs were read directly at `developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/` (markdown export) and `/workers/configuration/routing/custom-domains/`; the current rate-limit page shows `[[ratelimits]]` with `limit({ key })` and does not mark it paid-only. The README documents the WAF rule fallback if the binding is unavailable on an account.
- No deployment, Cloudflare API call, GitHub API call, token creation or push was performed.

**Escalations**

- None blocking. The README leaves the public-contact decision to the maintainer via `PUBLISH_CONTACT="false"` by default.

**Review round 1 fixes (F1-F3)**

- F1: `worker/src/index.js` rejects POSTs with an absent or non-allowlisted `Origin` (403) and requires `Content-Type: application/json` (415); tests cover disallowed/missing Origin, simple `text/plain`, missing/wrong Content-Type and `application/json; charset=utf-8`. `worker/README.md` notes non-browser clients can forge `Origin`, so the per-IP limit and honeypot remain the real guard.
- F2: missing or failing `RATE_LIMITER` now returns 503 with a logged reason unless `RATE_LIMIT_DISABLED="true"` is explicitly set; tests cover 503 + log, explicit `true`, and `false` staying fail-closed.
- F3: `worker/SETUP-from-user.md` is removed; `worker/README.md` states the maintainer's original design is the base for the contract/categories and that setup/deployment use the hardened `src/index.js`.

### Review verdicts

- 5089ebc640b3f8c05a4b8be3a004aedcb83298df reviewer @ coder2: REJECT
- 18e6d28f46b8ea95e4bcd94f9c1deb3b69c77b5d reviewer @ coder2: PASS
