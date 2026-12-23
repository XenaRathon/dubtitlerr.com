# dubtitlerr.com: notes for agents

The project site for DubTitlerr. It will be public: no personal names, emails, IPs, hostnames or secrets in any file.

## Stack

- Astro with the Starlight docs theme. Static output only: no adapter, no server.
- No analytics or cookies at runtime. Fonts and Material Symbols are self-hosted through `@fontsource` packages and Tailwind is compiled at build time, so the pages make no third-party font or CSS request. First-party inline scripts are fine (the before/after slider, audio preview, live subtitle catalogue and feedback form). Live data may come from the user's own GitHub repositories (the pre-made subtitles manifest).
- The four ported screens keep the Stitch layouts, sections, palette, type and icons. Each page carries a desktop tree and a mobile tree, switched by `lg:` classes; do not collapse them into one responsive layout. Their interactions run as small first-party scripts, self-contained.

## Commands

```sh
npm ci
npm run build     # must finish with no warnings you can fix
npm run preview   # serve dist/ to check the build
```

Check layouts at 390 px wide, 1440×900, and a large foldable inner screen (about 2200×2500).

## The facts rule

Every product claim on the site comes from DubTitlerr's own docs, never from a mockup or from memory:

- The site advertises the latest released tag (`v0.4.7` at the time of writing). Each claim must hold in `git show <tag>:README.md` and `git show <tag>:CHANGELOG.md` of the DubTitlerr repo. Work that exists only on `main` stays off the site until it is released.
- The install block is the Quickstart from DubTitlerr's `README.md` on `main`, copied exactly. It appears on the homepage and on `/docs/getting-started/`; keep both identical to the README.
- Describe the repair model as an "OpenAI-compatible endpoint" (people run local servers or hosted APIs).
- Before releasing a site change, fetch the tags (`git fetch origin --tags`) and check against the remote's tags, not a local clone's: a clone can carry tags that were never published.
