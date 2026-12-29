# dubtitlerr.com

The project site for [DubTitlerr](https://github.com/XenaRathon/DubTitlerr): a homepage with a demo video and a short docs section. Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build); the output is static HTML.

## Build and preview

Needs Node.js 22.23.4 or later (Astro 7's minimum; `package.json` declares it under `engines`).

```sh
npm ci            # install the exact dependency versions in package-lock.json
npm run dev       # local dev server with live reload
npm run build     # static site into dist/
npm run preview   # serve dist/ locally to check the build
```

## Layout

- `src/pages/index.astro`: the homepage. A standalone page (not Starlight) in plain HTML and CSS, with desktop and mobile trees switched by `lg:` classes. Its demo player is a native HTML5 video of DubTitlerr output (the desktop tree offers 720p first, the mobile tree 480p); inline scripts drive the review-card button, the live subtitle counts and the mobile menu.
- `src/content/docs/docs/`: the docs pages, served under `/docs/`. The sidebar is set in `astro.config.mjs`.
- `src/styles/starlight.css`: the docs' colours, matched to the homepage.
- `public/`: copied as is: `CNAME`, `favicon.svg`, `logo-lockup.png`, `og.png` (the 1200×630 link preview image) and `videos/` (the demo video at 720p and 480p).

The site loads no analytics, cookies, web fonts or third-party scripts at runtime. The homepage fetches live subtitle counts from GitHub's API.

## License

GPL-3.0, the same as DubTitlerr; see [LICENSE](LICENSE).
