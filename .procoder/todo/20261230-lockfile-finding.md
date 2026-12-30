# chore(deps): clear the blocking gate finding on the site's package-lock.json

Status: open
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder5), reviewer: (dubtitlerr-reviewer)
Owns: package.json, package-lock.json, worker/package.json, worker/package-lock.json, .procoder/todo/
Review: single
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-lock, branch chore/lockfile-finding. `procoder check` reports a blocking finding on the root package-lock.json (domutils 3.2.2). Find what the finding is, and fix it with the smallest dependency change (no major upgrades of the site toolchain). If it is a false positive or needs a waiver, change nothing and say so in Result. The site must still build.

## Acceptance criteria

- [ ] `procoder check` has no blocking finding.
- [ ] The site build succeeds.

## Evidence

## Result

The root lockfile finding is fixed and the site builds. **Criterion 1 is not met:** a second blocking finding is in `worker/package-lock.json`, outside `Owns:`.

### What changed

- `package.json`: npm `overrides` entry giving `svgo` `css-select` `^7.0.0`.
- `package-lock.json`: regenerated; the change is the `css-select` subtree. `domutils` goes from 3.2.2 to 4.1.2. Astro, Starlight and Tailwind do not move.

The finding was real, not a false positive: six advisories cover `domutils` up to 4.0.2, with no patched 3.x. The chain is astro, svgo 4.1.0, css-select 6, domutils 3. The override forces a major version above svgo's declared range, so remove it once svgo depends on css-select 7 or later. No new test was added: this is a dependency-only change, and the gate finding was the failing check.

### Checks run

- Criterion 1: `procoder check package.json package-lock.json` no longer reports `domutils`. `procoder check` with the change uncommitted gave the same one blocking line, exit 1:
  `BLOCKING     worker/package-lock.json  ws 8.23.1 has 2 known vulnerability(s), max severity 7.5 — upgrade it (security)`
- Criterion 2: `npm ci` and `npm run build` both exit 0; 9 pages built, no warning or error lines. The built files are byte-identical to the build before the change, outside the search index. Identical output means the build may not exercise svgo, so svgo was also run directly (below).
- `node --test tests/*.mjs`: 4 pass, 0 fail.
- The override in use: an svgo script with a `<style>` block, class, descendant, child, sibling and `:not()` selectors, `inlineStyles` and `removeAttributesBySelector` gave identical output before and after. `require('svgo')` still loads.

### Escalations

- `worker/package-lock.json`: `ws` 8.23.1 blocks the gate. It needs its own task, or `worker/` added to this one.
- Not blocking: `css-what` 7.0.0 (svgo's direct dependency) is still reported at info level, and `npm audit` still lists 5 moderate findings. Before the change, the forced fix it offered was an Astro downgrade, so it was not run.
