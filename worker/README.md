# DubTitlerr feedback relay Worker

A small Cloudflare Worker that lets visitors on dubtitlerr.com file a problem report without a GitHub account. It accepts a JSON `POST /report` on `api.dubtitlerr.com` and creates an issue in the repository for the selected category:

| Category    | Repository                        |
| ----------- | --------------------------------- |
| `subtitles` | `XenaRathon/DubTitlerr-subtitles` |
| `app`       | `xenarathon/dubtitlerr`           |
| `site`      | `XenaRathon/dubtitlerr.com`       |

## Deploy

1. Create a fine-grained GitHub personal access token for those three repositories with **Issues: Read and write** and no other repository permissions.
2. Install the Worker dependencies and deploy from this directory:

   ```sh
   npm install
   npx wrangler deploy
   ```

   `wrangler.toml` names the Worker `dubtitlerr-feedback`, attaches the custom domain `api.dubtitlerr.com`, and configures the rate limiting binding. The Custom Domain sends all paths on that host to the Worker; the Worker itself accepts only `POST /report` (and `OPTIONS /report` for CORS), returning 404 for other paths and 405 for other methods on `/report`.

3. Store the token as a Worker secret named `GITHUB_TOKEN` (never put its value in a file in this repository):

   ```sh
   npx wrangler secret put GITHUB_TOKEN
   ```

   The token is read from `env.GITHUB_TOKEN` at runtime. No secret values belong in `wrangler.toml`, source, tests or documentation.

Do not commit `.dev.vars`; it is ignored for local development only.

## Request contract

`POST /report` with `Content-Type: application/json` and a body like:

```json
{
  "category": "app",
  "title": "Short summary",
  "body": "What happened and what was expected",
  "show": "Optional show name",
  "episode": "Optional episode",
  "timestamp": "Optional timestamp",
  "tags": ["optional", "tags"],
  "env": "Optional environment details",
  "contact": "Optional contact — not published by default",
  "honeypot": ""
}
```

The Worker keeps the original request/response contract:

- `category` must be one of `subtitles`, `app` or `site`; `title` and `body` are required.
- Success returns HTTP 201 with `{ "ok": true, "repo": "...", "issue_number": 123, "issue_url": "..." }`.
- CORS allows `https://dubtitlerr.com` and `https://www.dubtitlerr.com`; other origins receive the default `https://dubtitlerr.com` allow-origin header and are blocked by the browser.
- Requests are only accepted on `/report`; anything else is 404 and non-POST methods on `/report` are 405.
- Issues are created with the label `user-report`. If GitHub rejects the labels (HTTP 422, including when the label does not exist in a repository), the Worker logs the failure and retries once without labels so the issue is still created.

### Body limit and spam controls

- The request body is capped at 16 KiB (16,384 bytes) before JSON parsing; a larger body returns 413.
- A non-empty `honeypot` field returns a quiet 200 `{ "ok": true }` without calling GitHub. The feedback form should include a hidden `honeypot` input that people leave empty.
- The per-IP rate limit uses the Cloudflare Workers Rate Limiting binding (`RATE_LIMITER`, 5 requests per 60 seconds per IP) defined in `wrangler.toml`; Cloudflare's current docs describe this binding without a paid-plan requirement. Over-limit requests return 429. If an account cannot use the binding, remove the `[[ratelimits]]` block and add a Cloudflare WAF rate limiting rule for `api.dubtitlerr.com/report` as the fallback.

### User text and HTML

All user-provided fields are escaped before they are placed in the Markdown issue body: HTML is entity-escaped, Markdown control characters are backslash-escaped, and every `@` is split with a zero-width space so handles such as `@user` or `@org/team` do not ping or link. Issue titles have HTML tags stripped and mentions neutralised too.

### Contact details

Issues are public. `PUBLISH_CONTACT` defaults to `"false"` in `wrangler.toml` and in the Worker code, so the `contact` field is **not** included in the issue body by default. A maintainer can opt in by setting `PUBLISH_CONTACT = "true"` in Wrangler; in that case a clearly labelled, sanitised `**Contact:**` line is added. Leave it off unless the maintainer decides the public exposure is acceptable.

### GitHub errors

GitHub's response text is written to the Worker log for the maintainer, never returned to the browser. Upstream and network failures return HTTP 502 with `{ "error": "GitHub API error" }`.

## Tests

Tests are offline and use Node's built-in test runner with a mocked `fetch`; they need no Cloudflare or GitHub network access:

```sh
npm test
```

They cover each category, bad categories, missing fields, route/method handling, CORS preflight, honeypot rejection, oversized bodies, GitHub error handling, label fallback, markdown/mention/HTML neutralisation, contact privacy, rate limiting, and the request/response contract.
