import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SOURCE = readFileSync(
  new URL("../src/pages/subtitles.astro", import.meta.url),
  "utf8",
);
const MAIN_SCRIPT = [
  ...SOURCE.matchAll(/<script is:inline>([\s\S]*?)<\/script>/g),
]
  .map((match) => match[1])
  .find((script) => script.includes("function subtitleUrl"));

function makeElement() {
  let html = "";
  const element = {
    children: [],
    textContent: "",
    href: "",
    hidden: false,
    value: "",
    className: "",
    type: "",
    onclick: null,
    setAttribute(name, value) {
      this[name] = String(value);
    },
    getAttribute(name) {
      return this[name] === null || this[name] === undefined ? "" : this[name];
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    querySelector() {
      return null;
    },
    classList: { toggle() {} },
  };
  Object.defineProperty(element, "innerHTML", {
    get() {
      return html;
    },
    set(value) {
      html = String(value);
      element.children = [];
    },
  });
  return element;
}

function loadPage() {
  assert.ok(
    MAIN_SCRIPT,
    "subtitles page must keep its inline catalogue script",
  );
  const elements = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement());
      return elements.get(id);
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    createElement() {
      return makeElement();
    },
  };
  const context = { document, console };
  vm.createContext(context);
  vm.runInContext(
    MAIN_SCRIPT +
      "\nglobalThis.__page = { subtitleUrl, mapEpisode, applyManifest, SHOW_DATA };",
    context,
  );
  return { page: context.__page, elements };
}

const RAW =
  "https://raw.githubusercontent.com/XenaRathon/DubTitlerr-subtitles/master/";

function episode(suffix, files, status = "unreviewed") {
  const title = `Test Show - S01E01 - ${suffix}`;
  return {
    show: "Test Show",
    season: "1",
    episode_title: title,
    duration_seconds: 100,
    status,
    files,
  };
}

test("an entry with null or missing files.ass offers only the .srt link", () => {
  const { page } = loadPage();
  const srtPath = "subtitles/Test Show/Season 1/Test Show - S01E01 - One.srt";
  const nullAss = episode("One", { ass: null, srt: { path: srtPath } });
  const missingAss = episode("Two", { srt: { path: srtPath } });
  const noFiles = episode("Three", undefined);

  assert.equal(page.subtitleUrl(nullAss, "ass"), null);
  assert.equal(page.subtitleUrl(missingAss, "ass"), null);
  assert.equal(page.subtitleUrl(noFiles, "ass"), null);
  assert.equal(
    page.subtitleUrl(nullAss, "srt"),
    RAW +
      "subtitles/Test%20Show/Season%201/Test%20Show%20-%20S01E01%20-%20One.srt",
  );

  const mapped = page.mapEpisode(nullAss);
  assert.equal(mapped.assUrl, null);
  assert.equal(mapped.srtUrl, page.subtitleUrl(nullAss, "srt"));
});

test("entries with a files.ass path keep both download links", () => {
  const { page } = loadPage();
  const assPath =
    "subtitles/Test Show/Season 1/Test Show - S01E01 - One.ass.xz";
  const srtPath = "subtitles/Test Show/Season 1/Test Show - S01E01 - One.srt";
  const withAss = episode("One", {
    ass: { path: assPath },
    srt: { path: srtPath },
  });

  assert.equal(
    page.subtitleUrl(withAss, "ass"),
    RAW +
      "subtitles/Test%20Show/Season%201/Test%20Show%20-%20S01E01%20-%20One.ass.xz",
  );
  assert.equal(
    page.subtitleUrl(withAss, "srt"),
    RAW +
      "subtitles/Test%20Show/Season%201/Test%20Show%20-%20S01E01%20-%20One.srt",
  );
});

test("rendered rows omit the .ass.xz button for null ass and show partially reviewed readably", () => {
  const { page, elements } = loadPage();
  const manifest = [
    episode(
      "Only Srt",
      {
        ass: null,
        srt: {
          path: "subtitles/Test Show/Season 1/Test Show - S01E01 - Only Srt.srt",
        },
      },
      "partially_reviewed",
    ),
    episode("Missing Ass", {
      srt: {
        path: "subtitles/Test Show/Season 1/Test Show - S01E01 - Missing Ass.srt",
      },
    }),
    episode("Both", {
      ass: {
        path: "subtitles/Test Show/Season 1/Test Show - S01E01 - Both.ass.xz",
      },
      srt: {
        path: "subtitles/Test Show/Season 1/Test Show - S01E01 - Both.srt",
      },
    }),
  ];

  page.applyManifest(page.SHOW_DATA["one-pace"], "one-pace", manifest);

  const rows = elements
    .get("episode-rows")
    .children.map((row) => row.innerHTML);
  assert.equal(rows.length, 3);
  assert.match(rows[0], /\.srt/);
  assert.ok(!rows[0].includes(".ass.xz"));
  assert.ok(!rows[0].includes("github.com/XenaRathon/DubTitlerr-subtitles"));
  assert.match(rows[1], /\.srt/);
  assert.ok(!rows[1].includes(".ass.xz"));
  assert.match(rows[2], /\.ass\.xz/);
  assert.match(rows[2], /\.srt/);

  assert.ok(rows[0].includes("partially reviewed"));
  assert.ok(!rows[0].includes("partially_reviewed"));
  assert.ok(
    elements.get("active-show-meta").textContent.includes("partially reviewed"),
  );
  assert.ok(
    !elements
      .get("active-show-meta")
      .textContent.includes("partially_reviewed"),
  );
});

test("public/favicon.ico is a non-empty ICO file", () => {
  const icon = readFileSync(new URL("../public/favicon.ico", import.meta.url));
  assert.ok(icon.length > 0);
  assert.deepEqual([...icon.subarray(0, 4)], [0, 0, 1, 0]);
});
