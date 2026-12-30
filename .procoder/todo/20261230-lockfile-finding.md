# chore(deps): clear the blocking gate finding on the site's package-lock.json

Status: open
Created: 2026-12-30
Type: code
Assigned: coder (dubtitlerr-coder5), reviewer: (dubtitlerr-reviewer)
Owns: package.json, package-lock.json, .procoder/todo/
Review: single
Route: none

## Description

Checkout /home/xena/work/dubtitlerr/dubtitlerr.com-lock, branch chore/lockfile-finding. `procoder check` reports a blocking finding on the root package-lock.json (domutils 3.2.2). Find what the finding is, and fix it with the smallest dependency change (no major upgrades of the site toolchain). If it is a false positive or needs a waiver, change nothing and say so in Result. The site must still build.

## Acceptance criteria

- [ ] `procoder check` has no blocking finding.
- [ ] The site build succeeds.

## Evidence
