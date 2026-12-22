# design(site): a new 1200x630 social card from the new brand

Status: closed 2026-12-22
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

- [x] `public/og.png` is 1200x630 with the new logo or lockup and only the banner's wording, all inside an 80 px margin.
- [x] `npm run build` passes and the diff touches only Owns files.

## Evidence

<!-- close-gate:begin sha256=31c94ec307fafd51051c80d4bb8d0c8ca1e0453f95a1fd7af3515314b612e748 -->

Head: 52d7b8fd37a81e760e3beaccb92e45f07781ce76
Criteria sha256: ae49533e737d92718be8ff41dc6f85293bb51d3a13e2a1b0c522bf52d101e2bc

- reviewer: code-reviewer2; review_sha b2ff392fda77dbbca6f62f1847c2f6ef25343d85; verdict PASS; file /home/xena/work/code/.team/reviews/20261222-social-card/reviewer-b2ff392.json; findings: 0 blocker, 0 should-fix, 0 nit, 0 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (dubtitlerr.com has no CI; npm run build checked by designer and reviewer)
<!-- close-gate:end -->

## Result

Replaced `public/og.png` with a 1200x630 social card built from the new brand. The old file was a
screenshot of a previous homepage; the new card is the brand lockup (icon + `DubTitlerr`) with the
banner's own tagline `DUB-MATCHED SUBTITLES FOR ANIME` beneath it, on the site's `dark-surface`
`#131319`. Everything sits inside a 145–153 px margin (≥ 80 px required), and the tagline stays legible
when the card is shown at 600 px wide. No other files changed; `npm run build` is clean. Not pushed.

### Worker checks

- Card composed in headless Chromium at exactly 1200x630 from the brand lockup plus the banner's own
  wording. `public/logo-lockup.png` was cropped to its content box (2160x645) and placed 900 px wide,
  centred; the tagline `DUB-MATCHED SUBTITLES FOR ANIME` sits below in Space Grotesk 500, 29 px,
  letter-spacing 6 px.
- Palette from `tailwind.config.cjs`: background `dark-surface` `#131319`, tagline
  `dark-on-surface-variant` `#CEC2D8`. No new claim or feature text; the only words are the lockup
  wordmark and the banner tagline.
- Margin check (non-background pixel bbox 150,145 → 1049,476 on 1200x630): left 150, top 145,
  right 150, bottom 153 — all ≥ 80 px.
- `npm run build` → `9 page(s) built`, `build Complete!`, no warnings.
- Review copies: `.team/review/og-card/new.png` (1200x630) and `new-small.png` (600x315, the same
  card scaled).

## Review

b2ff392 reviewer @ code-reviewer2: PASS, verdict file reviews/20261222-social-card/reviewer-b2ff392.json
criteria 2/2 met
