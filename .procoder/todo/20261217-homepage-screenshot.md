# site: show the real review queue on the homepage

Status: open
Created: 2026-12-17
Type: code
Review: single
Assigned: coder3 (cmd)
Reason: all three external docs reviews (2026-12-17) found the homepage shows only a stylised demo, never the real product, although screenshots exist in the DubTitlerr repo. Maintainer: go ahead (2026-12-17).
Owns: src/pages/index.astro, src/assets/ (one new image), .procoder/todo/20261217-homepage-screenshot.md (Result only)
Checkout: this worktree, branch `feat/homepage-screenshot`, from main

## Description

Facts rule (AGENTS.md): the screenshot and its caption must show released behaviour. Take `docs/images/review-inbox.png` from the DubTitlerr repo AT TAG v0.4.3 (`git -C <DubTitlerr checkout> show v0.4.3:docs/images/review-inbox.png`), not from main.

1. Add one section to the homepage, after the how-it-works steps and before the news cards, showing that screenshot with one caption line and descriptive alt text. The caption says what the review queue is, using only wording the tagged README or wiki uses for it (quote your source in Result). Keep the existing stylised demo as the concept demo.
2. Image: put it under src/assets/ and render it with Astro's image component so it is resized and served as an optimised format with width/height set (no layout shift); keep the page free of third-party requests. Check the file size the build emits.
3. Accessibility: alt text describes what the screenshot shows; contrast of the caption meets the existing muted-text level; respects prefers-reduced-motion (no animation added).
4. Check: `npm ci && npm run build` with no warnings; Playwright screenshots at 375x812, 390x844, 1440x900 and ~2200x2500: the section fits with no horizontal scroll, the image scales, nothing else moved. Say which screenshots you viewed.

Commit with no AI trailer; don't push. The writer seat runs documentation-writer and humanize on the caption before review.

## Acceptance criteria

- [ ] The homepage shows the v0.4.3 review-inbox screenshot in one new section with a caption whose wording comes from the tagged README or wiki, and descriptive alt text.
- [ ] The image is optimised through Astro's image pipeline with dimensions set, no third-party requests, and the four layouts are checked with no horizontal scroll; npm run build passes with no warnings.

## Evidence

## Result

