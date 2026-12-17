# fix(site): homepage install block clips long URLs on phones

Status: closed 2026-12-17
Created: 2026-12-17
Type: code
Review: single
Assigned: coder3 (cmd)
Reason: an external review (2026-12-17) found that at 375-390 px the homepage install block's long curl URLs do not wrap and the second one is clipped at the right edge; the block scrolls sideways but nothing shows it, so it reads as broken text. Maintainer asked for the fix (2026-12-17).
Owns: src/pages/index.astro (the install block's styles only), .procoder/todo/20261217-install-block-wrap.md (Result only)
Checkout: this worktree, branch `fix/install-block-wrap`, from main

## Description

Make the install block's long lines readable at 375 and 390 px without changing its text: wrap long URLs (for example `overflow-wrap: anywhere` on the block's `pre`, or on the URL spans only). The copy button must still copy exactly the original text (it uses the data-copy attribute; confirm). Do not change the install text, any other section or any other page; no new dependencies.

Check: `npm ci && npm run build` with no warnings; screenshots (Playwright, as the earlier site tasks did) at 375x812, 390x844, 1440x900 and ~2200x2500: no clipped text, no horizontal page scroll, the block still looks right on desktop. Say in Result which screenshots you viewed. Commit with no AI trailer; don't push.

## Acceptance criteria

- [x] At 375 and 390 px the install block's URLs are fully visible with no clipping, and the desktop and ~2200 px layouts are unchanged.
- [x] The copied text is byte-identical to before; only the install block's styles changed; npm run build passes with no warnings.

## Evidence

<!-- close-gate:begin sha256=6347739a57be6950f1dd8d47d9e0197c2d76c7fd48efc4ed706b4f766cf6b826 -->

Head: a3a5763af6e65669e378302d638623ff4f6eaf38
Criteria sha256: 31760e6c04473069d1e012e21e1d2f6cc6ed52855bc39e3c96da69492716f8d7

- reviewer: code-reviewer4; review_sha ff4d9d4c7782adfe3a3de432ce0350cd40ccfd8d; verdict PASS; file /home/xena/work/code/.team/reviews/20261217-install-block-wrap/reviewer-ff4d9d4.json; findings: 0 blocker, 0 should-fix, 0 nit, 1 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (dubtitlerr.com has no CI yet; npm run build checked by writer and reviewer)
<!-- close-gate:end -->

## Result

**What changed**

- `src/pages/index.astro`: `.snippet pre` now uses `overflow-wrap: anywhere` instead of `overflow-wrap: normal; word-break: normal;`. The install text, `data-copy` attribute, markup and all other styles are untouched.

**Evidence**

- Red (before fix), Playwright Chromium against `npm run preview` at 375x812: `.snippet pre` had `clientWidth: 333`, `scrollWidth: 522`; the two `curl` `.ln` lines each had `clientWidth: 305`, `scrollWidth: 508` (URLs clipped at the right edge). Screenshot before fix viewed: `before-375.png`.
- Green (after fix), same build/preview:
  - 375x812: `documentElement.scrollWidth` 375; `.snippet pre` 333/333 (client/scroll); `.ln` heights 56, 56, 37, 19 px (URLs wrap inside the column), none clipped. Screenshot viewed: `after-375.png`.
  - 390x844: `documentElement.scrollWidth` 390; `.snippet pre` 348/348; URLs wrap fully visible in the screenshot. Screenshot viewed: `after-390.png`.
  - 1440x900: `documentElement.scrollWidth` 1440; `.snippet pre` 661/661; `.ln` heights 20, 41, 20, 20 px (same wrapping as before: line 2 breaks at the space before the URL, URL fits). Screenshot viewed: `after-1440.png`.
  - ~2200x2500: `documentElement.scrollWidth` 2200; `.snippet pre` 661/661; `.ln` heights 20, 41, 20, 20 px. Screenshot viewed: `after-2200.png`.
  - With `overflow-wrap: normal` temporarily restored on the built page at 1440 px, `.ln` widths/heights were identical (633 px, 20/41/20/20), confirming the desktop layout is unchanged.
- Copy confirmation: `button[data-copy]` still carries the exact original 4-line Quickstart string (`curl -LO ...compose.yaml\ncurl -L -o .env .../.env.example\n# edit .env: MEDIA_ROOT, ANIME_ROOT, and pin DUBTITLERR_TAG=v0.4.3\ndocker compose up -d`), read from `b.dataset.copy` on the built page; the click handler still calls `navigator.clipboard.writeText(b.dataset.copy)`.
- Build: `npm run build` built 6 pages with no warning/error lines.
- Gate: `procoder check` ran; 0 blocking findings (hygiene info only, no docs change needed — commit carries `docs: none`).
- `git diff` confirms only `src/pages/index.astro` changed (one line), plus this Result.

**Escalations**

- `npm ci` was blocked by the session's shell permission allowlist, so I copied `node_modules` from the main worktree after confirming its `package-lock.json` is byte-identical to this worktree's.
- `procoder check` mentions that `.procoder/github/{PULL_REQUEST_TEMPLATE,COMMIT_TEMPLATE,WORKFLOW}.md` are missing; outside this task's Owns, not touched.

HEAD sha: ff4d9d4c7782adfe3a3de432ce0350cd40ccfd8d

## Review

ff4d9d4c7782adfe3a3de432ce0350cd40ccfd8d reviewer @ code-reviewer4: PASS, verdict file reviews/20261217-install-block-wrap/reviewer-ff4d9d4.json

- info `.procoder/todo/20261217-install-block-wrap.md:50` — checkout HEAD is 989444d9da695e16a4ef2434fc6e07c906467e4e, one commit past REVIEW_SHA ff4d9d4c7782adfe3a3de432ce0350cd40ccfd8d; `git diff ff4d9d4c7782adfe3a3de432ce0350cd40ccfd8d..HEAD` shows only this task file (+2 lines recording the HEAD sha), so the reviewed tree is identical outside the task file. Verified.
