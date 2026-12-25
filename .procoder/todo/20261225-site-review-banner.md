# docs(site): subtitles banner no longer says nothing is human-checked

Status: closed 2026-12-25
Created: 2026-12-25
Type: code
Review: single
Route: none
Assigned: writer code-writer, reviewer (code-critic)
Reason: published episodes can be partially_reviewed since 0.5.0; the user picked this wording (2026-12-25, answer "a").
Owns: src/pages/subtitles.astro, this file (Result only)
Checkout: worktree /home/xena/work/code/dubtitlerr.com-banner, branch `fix/review-banner`

## Description

On the Subtitles page, replace the claim that the shared subtitles "haven't been human-checked yet" with the user's chosen wording, verbatim: "Auto-generated drafts. Some episodes have had a few lines checked by a person; none are fully checked." Keep the banner's layout and styling; change every desktop and mobile instance of that claim, and any sentence on the page that contradicts it. Change nothing else.

## Acceptance criteria

- [x] Every instance of the banner claim on the Subtitles page reads the chosen wording, and nothing on the page says no episode is human-checked.
- [x] The build passes with no fixable warnings.

## Evidence

<!-- close-gate:begin sha256=0671ea333cec338c5db19ab68fa0fb7d21aa8c025e89eb2aa8535d5914935ce2 -->

Head: cda8ec22a2d5d60c7cf29dfe3bc7fed0151329b9
Criteria sha256: ecd0f62b54fa0de81d06a372955e718d31642c03c8e53134912ca5e59b1257af

- reviewer: code-reviewer; review_sha cda8ec22a2d5d60c7cf29dfe3bc7fed0151329b9; verdict PASS; file /home/xena/work/code/.team/reviews/20261225-site-review-banner/reviewer-cda8ec2.json; findings: 0 blocker, 0 should-fix, 0 nit, 1 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (site repo has no CI)
<!-- close-gate:end -->

## Result

Reader: people deciding whether to download the shared subtitles.

Changed `src/pages/subtitles.astro` line 78 only: the banner now reads "Auto-generated drafts. Some episodes have had a few lines checked by a person; none are fully checked." followed by the unchanged report sentence. Layout and classes are untouched. This is the only instance in the file (one banner shared by the desktop and mobile trees); I grepped for draft, checked, human, reviewed and auto-generated, and nothing else on the page says no episode is human-checked. The per-show "status: unreviewed" labels are manifest statuses, left as is.

Checked: `npm ci && npm run build` gives 9 pages, no warnings; the built `dist/subtitles/index.html` has the new sentence and no "human-checked". No em dashes added. Not pushed.
