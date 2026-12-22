# design(site): a new 1200x630 social card from the new brand

Status: open
Created: 2026-12-22
Type: code
Review: single
Route: none
Assigned: designer@pi (code-designer3), reviewer: (code-reviewer2)
Reason: user 2026-12-22 chose a new card. The current `public/og.png` is a screenshot of an old homepage design; the wide brand banner from her Stitch project loses the name and tagline when link previews crop it.
Owns: public/og.png, .procoder/todo/20261222-social-card.md (Result section only)
Checkout: worktree /home/xena/work/code/dubtitlerr.com-ogcard, branch `design/social-card`, from origin/main 501cb6d

## Description

Read `~/work/code/.team/roles/designer.md`, then `AGENTS.md`. Make `public/og.png` at exactly 1200x630 from the new brand: the logo or lockup and the banner's own wording (the Stitch project's `dubtitlerr-banner.svg` or `.png`, and `public/logo-lockup.png`), in the site's new palette (`tailwind.config.cjs`). Same words as the banner: add no new claim or feature text. Keep the logo, name and tagline inside a safe margin of at least 80 px on every side, readable when shown 600 px wide. Read-only in Stitch: never edit, generate or upload there.

Check the card at 1200x630 and scaled to 600x315 by opening both. Copy the two images to `/home/xena/work/code/.team/review/og-card/new.png` and `new-small.png`. `npm ci && npm run build` clean. Commit (no AI trailer, no personal data), do not push. Write what you did in the Result section.

## Acceptance criteria

- [ ] `public/og.png` is 1200x630 with the new logo or lockup and only the banner's wording, all inside an 80 px margin.
- [ ] `npm run build` passes and the diff touches only Owns files.

## Evidence

## Result

(worker fills)
