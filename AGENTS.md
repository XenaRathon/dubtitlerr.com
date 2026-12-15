# dubtitlerr.com: notes for agents

The project site for DubTitlerr. It will be public: no personal names, emails, IPs, hostnames or secrets in any file.

## Stack

- Astro with the Starlight docs theme. Static output only: no adapter, no server.
- No analytics, cookies, third-party fonts or third-party scripts at runtime. Keep dependencies to Astro and Starlight unless something is clearly needed.
- The homepage (`src/pages/index.astro`) is standalone HTML and CSS. Its toggle works without JavaScript; keep it that way.

## Commands

```sh
npm ci
npm run build     # must finish with no warnings you can fix
npm run preview   # serve dist/ to check the build
```

Check layouts at 390 px wide, 1440×900, and a large foldable inner screen (about 2200×2500).

## The facts rule

Every product claim on the site comes from DubTitlerr's own docs, never from a mockup or from memory:

- The site advertises the latest released tag (`v0.4.1` at the time of writing). Each claim must hold in `git show <tag>:README.md` and `git show <tag>:CHANGELOG.md` of the DubTitlerr repo. Work that exists only on `main` stays off the site until it is released.
- The install block is the Quickstart from DubTitlerr's `README.md` on `main`, copied exactly. It appears on the homepage and on `/docs/getting-started/`; keep both identical to the README.
- Describe the repair model as an "OpenAI-compatible endpoint" (people run local servers or hosted APIs).
- Before releasing a site change, fetch the tags (`git fetch origin --tags`) and check against the remote's tags, not a local clone's: a clone can carry tags that were never published.
