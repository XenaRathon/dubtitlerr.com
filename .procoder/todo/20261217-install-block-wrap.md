# fix(site): homepage install block clips long URLs on phones

Status: open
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

- [ ] At 375 and 390 px the install block's URLs are fully visible with no clipping, and the desktop and ~2200 px layouts are unchanged.
- [ ] The copied text is byte-identical to before; only the install block's styles changed; npm run build passes with no warnings.

## Evidence

## Result

