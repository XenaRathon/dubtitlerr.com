---
title: Report a problem
description: Where to report a DubTitlerr bug or request a feature.
---

Open an issue in the DubTitlerr repository and pick a form:
**[bug report or feature request](https://github.com/XenaRathon/DubTitlerr/issues/new/choose)**.

The forms ask for the version, your install method, the GPU and logs, so include those if you can.
Blank issues are turned off. If you are not sure which form fits, start with the bug report and say
what you expected and what happened instead.

## What to include

- The DubTitlerr version (for example `v0.4.3`) and how you installed it (container image or source).
- The show and episode, and a timestamp if the problem is on one line.
- `docker logs <container>` output from around the episode, with any `PLEX_TOKEN` or `REVIEW_TOKEN`
  value redacted if it appears in a URL.
- Your configuration: output mode, repair endpoint type, and anything you changed from the defaults.

## Usage questions

Asking how to do something is a docs question, not an issue. Start at
[Getting started](https://dubtitlerr.com/docs/getting-started/) or the
[wiki](https://github.com/XenaRathon/DubTitlerr/wiki), and use the issue forms above when you have found
a bug or want a change.
