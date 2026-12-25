# docs(site): warn not to press Apply until 0.5.1

Status: closed 2026-12-25
Created: 2026-12-25
Type: code
Review: single
Route: none
Assigned: writer code-writer, reviewer (code-critic)
Reason: live bug DubTitlerr#305; the user approved warning users now.
Owns: src/content/docs/docs/whats-new.md and any docs page that tells users to press Apply or run --pickup-waiting, this file (Result only)
Checkout: worktree /home/xena/work/code/dubtitlerr.com-warn, branch `fix/apply-warning`

## Description

Add a visible warning (Starlight aside) at the top of the 0.5.0 What's new section and wherever a page tells users to press Apply or run `review_apply.py --pickup-waiting`: "Until 0.5.1, do not press Apply on the review page or run `review_apply.py --pickup-waiting`. The rebuild runs the repair model again, and if it words a suggestion differently it can override choices you made in review (https://github.com/XenaRathon/DubTitlerr/issues/305). Your saved decisions are not lost. A fix is being made for 0.5.1." Change nothing else.

## Acceptance criteria

- [x] Every page that tells users to press Apply or run the pickup command shows the warning, and it claims nothing beyond the text above.
- [x] The build passes with no fixable warnings.

## Evidence

<!-- close-gate:begin sha256=d8e90c1628aad6b46d26e7f9e9f4e58ad011d60185210b5bd6eb12419fcd525e -->

Head: d46201fc910a2138eda5228747cb1409e441d26d
Criteria sha256: d5b750ff40e95606162fcd92bad73d2373aac54ce0328d64f220bd5fd298d715

- reviewer: code-reviewer; review_sha 08ae9dc776acaf09690e5cced356cc51c5b1a086; verdict PASS; file /home/xena/work/code/.team/reviews/20261225-site-apply-warning/reviewer-08ae9dc.json; findings: 0 blocker, 0 should-fix, 0 nit, 1 info

Tree equality: the head equals each reviewed commit outside the task file.

CI: none (site repo has no CI)
<!-- close-gate:end -->

## Result

Reader: anyone running DubTitlerr 0.5.0 who might press Apply on the review page or run the pickup command.

Added the warning, word for word, as a caution aside in `src/content/docs/docs/whats-new.md`: at the top of the 0.5.0 section and again just before "If you run the subtitle publisher", which is after the Smaller fixes bullets that mention Apply and the `--pickup-waiting` command. A grep of `src` for Apply and `pickup-waiting` finds those two mentions only, both on this page, so no other page needed it. Nothing else changed.

Checked: `npm ci && npm run build` gives 9 pages and no warnings; the built page contains two asides; no em dashes. Not pushed.

## Review

08ae9dc reviewer @ code-reviewer: PASS, verdict file reviews/20261225-site-apply-warning/reviewer-08ae9dc.json
criteria 2/2 met

1. [I1] `src/content/docs/docs/whats-new.md:14` — info: The intro paragraph still lists 'Apply queues the rebuild' as a 0.5.0 change; it sits directly under the first warning, so readers see the warning first. Left as is because the task says change nothing else.

08ae9dc reviewer @ code-reviewer: PASS, verdict file reviews/20261225-site-apply-warning/reviewer-08ae9dc.json
criteria 2/2 met

1. [I1] `src/content/docs/docs/whats-new.md:14` — info: The intro paragraph still lists 'Apply queues the rebuild' as a 0.5.0 change; it sits directly under the first warning, so readers see the warning first. Left as is because the task says change nothing else.
