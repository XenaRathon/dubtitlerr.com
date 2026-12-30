# chore(deps): clear the blocking gate finding on the site's package-lock.json

Status: closed 2026-12-30
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder5), reviewer: (dubtitlerr-reviewer)
Owns: package.json, package-lock.json, worker/package.json, worker/package-lock.json, .procoder/todo/
Review: single
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-lock, branch chore/lockfile-finding. `procoder check` reports a blocking finding on the root package-lock.json (domutils 3.2.2). Find what the finding is, and fix it with the smallest dependency change (no major upgrades of the site toolchain). If it is a false positive or needs a waiver, change nothing and say so in Result. The site must still build.

## Acceptance criteria

- [x] `procoder check` has no blocking finding.
- [x] The site build succeeds.

## Evidence

<!-- close-gate:begin sha256=9f7b0b7f7e789df04ddbfb968a80ada141485dee63b398c0a80a3981f1f9278b -->

Head: 2638d36fb268b5795bfa0d00aca61788aa0fb3f0
Criteria sha256: 722c88f2ca33a14ddae4c37542c3489bbe1f671213f0e517fe72d347f906215d

- reviewer: dubtitlerr-reviewer; review_sha 2638d36fb268b5795bfa0d00aca61788aa0fb3f0; verdict PASS; file /home/xena/work/dubtitlerr/.team/reviews/20261230-lockfile-finding/reviewer-2638d36.json; findings: 0 blocker, 0 should-fix, 0 nit, 0 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (website repo runs no CI checks; reviewer reran build and relay tests)
<!-- close-gate:end -->

## Result

Both blocking findings are fixed: `procoder check` has none, and the site builds. `feat/share-intake`'s `worker-share` has the same `ws` finding (see Escalations).

### What changed

- `package.json`: npm `overrides` entry giving `svgo` `css-select` `^7.0.0`.
- `package-lock.json`: regenerated; the change is the `css-select` subtree. `domutils` goes from 3.2.2 to 4.1.2. Astro, Starlight and Tailwind do not move.
- `worker/package.json`: npm `overrides` entry giving `miniflare` `ws` `^8.23.2`.
- `worker/package-lock.json`: only `ws` changes, 8.23.1 to 8.23.4.

The finding was real, not a false positive: six advisories cover `domutils` up to 4.0.2, with no patched 3.x. The chain is astro, svgo 4.1.0, css-select 6, domutils 3. The override forces a major version above svgo's declared range, so remove it once svgo depends on css-select 7 or later. The relay finding was real too: two advisories (GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr) are fixed in `ws` 8.23.2, while `miniflare`, including its latest release, pins 8.23.1 exactly. Remove that override once `miniflare` pins 8.23.2 or later. `npm audit` reports nothing for the old relay lockfile; the gate and OSV (the source of the two IDs) do. `ws` is a dev-only dependency there, reached through `wrangler`. No new test was added: this is a dependency-only change, and the gate finding was the failing check.

### Checks run

- Criterion 1: `procoder check package.json package-lock.json worker/package.json worker/package-lock.json` plus this task file, after the commits: 5 clean, 0 blocking. Plain `procoder check`, run with the relay change uncommitted, also had 0 blocking.
- Relay: `npm ci` and `npm test` in `worker/`: 36 pass, 0 fail; `npm ls ws` shows 8.23.4. `wrangler dev` started on localhost and answered a POST to `/` with the Worker's 404 JSON; `wrangler deploy --dry-run` bundled. No WebSocket traffic was tested directly. Nothing was deployed.
- Criterion 2: `npm ci` and `npm run build` both exit 0; 9 pages built, no warning or error lines. The built files are byte-identical to the build before the change, outside the search index. Identical output means the build may not exercise svgo, so svgo was also run directly (below).
- `node --test tests/*.mjs`: 4 pass, 0 fail.
- The override in use: an svgo script with a `<style>` block, class, descendant, child, sibling and `:not()` selectors, `inlineStyles` and `removeAttributesBySelector` gave identical output before and after. `require('svgo')` still loads.

### Escalations

- `worker-share/package-lock.json` on `feat/share-intake` locks `ws` 8.23.1 (under `miniflare` 5.20261217.1), so after a merge the gate would block on it too. It needs the same override in `worker-share/package.json` and a regenerated lockfile; that branch was not changed.
- Not blocking: `css-what` 7.0.0 (svgo's direct dependency) is still reported at info level, and `npm audit` still lists 5 moderate findings. Before the change, the forced fix it offered was an Astro downgrade, so it was not run.
