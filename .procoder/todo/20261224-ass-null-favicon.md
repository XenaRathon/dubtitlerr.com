# site: no .ass link when files.ass is null; add favicon.ico

Status: closed 2026-12-25
Created: 2026-12-24
Type: code
Review: single
Route: none
Assigned: coder4 (code-coder4)
Reason: the publisher now writes files.ass: null for .srt-only episodes; favicon.ico 404s.
Owns: src/ (subtitle page), public/favicon.ico, tests, this file (Result only)
Checkout: worktree /home/xena/work/code/dubtitlerr.com-null, branch `fix/ass-null-favicon`

## Description

Read `~/work/code/.team/roles/coder.md` and the repo AGENTS.md if present. (1) Where the subtitle page builds download links, an entry with `files.ass` null or missing must offer only the `.srt` (no `.ass.xz` link, no broken button). Also show the status value `partially_reviewed` readably if the page shows status. (2) Add `public/favicon.ico` from `/home/xena/Documents/DubTitlerr Assests/dubtitlerr-logo-pack.zip` (the simplified favicon variant). Run the site's build and checks. One `## Result` heading, commit, don't push, then `echo done > /home/xena/work/code/.team/notes/site-null.done`.

## Acceptance criteria

- [x] An entry with no .ass offers only .srt; entries with .ass are unchanged.
- [x] favicon.ico is in the build output.

## Evidence

<!-- close-gate:begin sha256=195d07ea0a2845a1437f770e9abc556b5b8ae5a6245a581595b8b41ea28a90f3 -->

Head: 2a94650d7decbfcabb203599c06ed0a83f8a17d6
Criteria sha256: cd7c9e4bc6cfb74ce1a21015ef2e0048707f659b678693d257ce09d8275f04b2

- reviewer: code-coder2 (acting reviewer); review_sha df018d1f9634c323d5ec1d93a2bc1f5485f57674; verdict PASS; file /home/xena/work/code/.team/reviews/20261224-ass-null-favicon/reviewer-df018d1.json; findings: 0 blocker, 0 should-fix, 0 nit, 0 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (site repo has no CI)
<!-- close-gate:end -->

## Result

The subtitle catalogue now offers only the `.srt` link when a manifest entry has no `files.ass`, and renders `partially_reviewed` as "partially reviewed". The simplified `favicon.ico` is in `public/` and in the static build output.

1. **What changed.**
   - `src/pages/subtitles.astro`: `subtitleUrl(item, ext)` no longer synthesises an `.ass.xz` URL when `files.ass` is `null`, missing, or has no usable path; a valid `files.ass.path` is still used unchanged, and `.srt` keeps its explicit path/fallback. `renderEpisodes()` no longer falls back to the repository folder for a missing download button and omits any `.ass.xz` button when `ep.assUrl` is absent. Added `formatStatus()` to turn underscores into spaces, used for the desktop show meta, episode status badges and mobile live-sync status text (`partially_reviewed` -> `partially reviewed`).
   - `public/favicon.ico`: extracted `dubtitlerr-favicon-simple.ico` from `dubtitlerr-logo-pack.zip` (the simplified favicon variant; SHA-256 `f15d0017...d12f8a9ac`, identical to the pack's `favicon.ico` and distinct from `favicon-full-mark.ico`).
   - `tests/subtitles.test.mjs`: executes the page's inline script in a VM and covers null/missing `files.ass`, explicit `.ass` unchanged, rendered rows/badges and the ICO header.
   - Commit: `987a074` (`fix(site): drop null .ass links and add simplified favicon`); branch `fix/ass-null-favicon`, not pushed.

2. **Evidence.**
   - Test-first run before the fix: `node --test tests/subtitles.test.mjs` -> 1 passed, 3 failed (`subtitleUrl` returned a synthesized `.ass.xz` URL for null `files.ass`, the rendered row still carried `.ass.xz`, and `public/favicon.ico` was missing).
   - After the fix: `node --test tests/subtitles.test.mjs worker/test/worker.test.js` -> `40 passed, 0 failed` (4 page/favicon tests + 36 existing worker tests).
   - `npm ci` then `npm run build` -> exit 0, `9 page(s) built in 1.30s`, `Complete!`, no warnings; `dist/favicon.ico` exists (2056 bytes) and `cmp public/favicon.ico dist/favicon.ico` matches; the built `dist/subtitles/index.html` contains `formatStatus`, `if (ext === 'ass') return null` and the `.ass.xz` button guard.
   - Gate on changed files: `printf 'src/pages/subtitles.astro\ntests/subtitles.test.mjs\npublic/favicon.ico\n.procoder/todo/20261224-ass-null-favicon.md\n' | PATH=... procoder check --paths-from -` -> exit 0, `2 clean, 0 unformatted, 0 unchecked, 2 out of scope, 3 hygiene finding(s) (0 blocking)`.

3. **Escalations.**
   - `README.md:21` still lists the `public/` files without `favicon.ico`; README is outside this task's `Owns:` so it was left untouched.
   - `astro.config.mjs:17` still sets Starlight's `<link rel="icon">` to `/favicon.svg`; also outside `Owns:`. `public/favicon.ico` is served at `/favicon.ico` and copied to `dist/favicon.ico` for browsers that request it directly.

## Review

df018d1 reviewer @ code-coder2 (acting reviewer): PASS, verdict file reviews/20261224-ass-null-favicon/reviewer-df018d1.json
criteria 2/2 met
