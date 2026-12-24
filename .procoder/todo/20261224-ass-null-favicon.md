# site: no .ass link when files.ass is null; add favicon.ico

Status: open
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

- [ ] An entry with no .ass offers only .srt; entries with .ass are unchanged.
- [ ] favicon.ico is in the build output.

## Evidence

## Result
