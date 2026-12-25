# docs(site): warn not to press Apply until 0.5.1

Status: open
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

- [ ] Every page that tells users to press Apply or run the pickup command shows the warning, and it claims nothing beyond the text above.
- [ ] The build passes with no fixable warnings.

## Evidence

## Result

## Review
