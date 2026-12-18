# Cloudflare Worker — GitHub Issue Relay

This single-file Cloudflare Worker lets visitors on **dubtitlerr.com** (hosted on GitHub Pages) submit problem reports without a GitHub account, and routes each report to the right repository:

- `subtitles` → `XenaRathon/DubTitlerr-subtitles`
- `app` → `xenarathon/dubtitlerr`
- `site` → `XenaRathon/dubtitlerr.com`

---

## 1. Create a fine-grained GitHub Token

1. Go to **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token**.
3. Under **Repository access**, select **Only select repositories** and pick:
   - `DubTitlerr-subtitles`
   - `dubtitlerr`
   - `dubtitlerr.com` (or whatever your site repo is named)
4. Under **Repository permissions**, set **Issues** to **Read and write** (leave everything else as No access).
5. Copy the generated token.

---

## 2. Create the Worker in Cloudflare (Free Plan)

1. Log in to your **Cloudflare Dashboard → Workers & Pages → Create → Create Worker**.
2. Name it `dubtitlerr-feedback` and click **Deploy**.
3. Click **Edit code** and paste the Worker script below, then click **Deploy**:

```js
const REPO_MAP = {
  subtitles: "XenaRathon/DubTitlerr-subtitles",
  app: "xenarathon/dubtitlerr",
  site: "XenaRathon/dubtitlerr.com",
};

const ALLOWED_ORIGINS = [
  "https://dubtitlerr.com",
  "https://www.dubtitlerr.com",
];

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : "https://dubtitlerr.com";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const repo = REPO_MAP[payload.category];
    const title = String(payload.title || "").trim().slice(0, 200);
    const bodyText = String(payload.body || "").trim().slice(0, 4000);

    if (!repo || !title || !bodyText) {
      return new Response(JSON.stringify({ error: "Missing category, title, or body" }), {
        status: 400,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const metaLines = [];
    if (payload.show) metaLines.push(`**Show:** ${payload.show}`);
    if (payload.episode) metaLines.push(`**Episode:** ${payload.episode}`);
    if (payload.timestamp) metaLines.push(`**Timestamp:** ${payload.timestamp}`);
    if (Array.isArray(payload.tags) && payload.tags.length) {
      metaLines.push(`**Tags:** ${payload.tags.join(", ")}`);
    }
    if (payload.env) metaLines.push(`**Environment:** ${payload.env}`);
    if (payload.contact) metaLines.push(`**Contact:** ${payload.contact}`);

    const issueBody = [
      metaLines.length ? metaLines.join("\n") + "\n\n---\n" : "",
      bodyText,
      "\n\n---\n*Submitted via dubtitlerr.com feedback form*",
    ].join("");

    const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "dubtitlerr-feedback-worker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        body: issueBody,
        labels: ["user-report"],
      }),
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return new Response(JSON.stringify({ error: "GitHub API error", detail: errText }), {
        status: 502,
        headers: { ...headers, "Content-Type": "application/json" },
      });
    }

    const created = await ghRes.json();
    return new Response(
      JSON.stringify({
        ok: true,
        repo,
        issue_number: created.number,
        issue_url: created.html_url,
      }),
      {
        status: 201,
        headers: { ...headers, "Content-Type": "application/json" },
      }
    );
  },
};
```

---

## 3. Add the Secret & Custom Route

1. In your Worker's page, go to **Settings → Variables and Secrets → Add**.
2. Choose **Secret**, name it `GITHUB_TOKEN`, paste your fine-grained GitHub token, and save.
3. Under **Settings → Domains & Routes → Add → Custom Domain**, enter `api.dubtitlerr.com` (Cloudflare configures the DNS record automatically).
4. The feedback form on `dubtitlerr.com` already posts to `https://api.dubtitlerr.com/report`.
