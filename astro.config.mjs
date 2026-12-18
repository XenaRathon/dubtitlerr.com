// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

const repo = "https://github.com/XenaRathon/DubTitlerr";
const wiki = `${repo}/wiki`;

export default defineConfig({
  site: "https://dubtitlerr.com",
  // static HTML only: no adapter, no server
  output: "static",
  integrations: [
    starlight({
      title: "DubTitlerr",
      description:
        "Self-hosted English subtitles that match the anime dub: Whisper transcribes the dub audio, a per-show glossary fixes names, a model behind any OpenAI-compatible endpoint repairs weak lines, and signs and songs merge into the same track.",
      favicon: "/favicon.svg",
      logo: { src: "./src/assets/mark.svg", alt: "" },
      customCss: ["./src/styles/starlight.css"],
      social: [{ icon: "github", label: "GitHub", href: repo }],
      head: [
        {
          tag: "meta",
          attrs: {
            property: "og:image",
            content: "https://dubtitlerr.com/og.png",
          },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:card", content: "summary_large_image" },
        },
      ],
      sidebar: [
        { label: "Getting started", slug: "docs/getting-started" },
        { label: "What's new", slug: "docs/whats-new" },
        { label: "Configuration", slug: "docs/configuration" },
        { label: "Pre-made dubtitles", slug: "docs/subtitles" },
        { label: "Report a problem", slug: "docs/report" },
        {
          label: "Links",
          items: [
            { label: "All links", slug: "docs/links" },
            { label: "GitHub", link: repo, attrs: { rel: "noopener" } },
            { label: "Releases", link: `${repo}/releases` },
            { label: "Wiki", link: wiki },
          ],
        },
      ],
    }),
  ],
});
