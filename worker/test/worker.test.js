/* global Request, Response */
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ORIGIN = "https://dubtitlerr.com";
const CLIENT_IP = "test-client-ip";

function makeEnv(overrides = {}) {
  return {
    GITHUB_TOKEN: "test-token",
    PUBLISH_CONTACT: "false",
    RATE_LIMITER: { limit: async () => ({ success: true }) },
    ...overrides,
  };
}

function makeRequest(payload, options = {}) {
  const {
    method = "POST",
    path = "/report",
    headers = {},
    body,
    origin = ORIGIN,
    contentType = "application/json",
    url = `https://api.dubtitlerr.com${path}`,
  } = options;
  const requestHeaders = { "CF-Connecting-IP": CLIENT_IP };
  if (origin !== null) requestHeaders.Origin = origin;
  if (contentType !== null) requestHeaders["Content-Type"] = contentType;
  Object.assign(requestHeaders, headers);
  const init = {
    method,
    headers: requestHeaders,
  };
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    init.body = body ?? JSON.stringify(payload);
  }
  return new Request(url, init);
}

async function withMockFetch(handler, run) {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return handler(String(url), init, calls.length);
  };
  try {
    return await run(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

function ghCreated() {
  return new Response(
    JSON.stringify({
      number: 42,
      html_url: "https://github.com/XenaRathon/DubTitlerr/issues/42",
    }),
    { status: 201, headers: { "Content-Type": "application/json" } },
  );
}

function captureConsole(t) {
  const records = [];
  const originalError = console.error;
  const originalWarn = console.warn;
  console.error = (...args) =>
    records.push({ level: "error", text: args.map(String).join(" ") });
  console.warn = (...args) =>
    records.push({ level: "warn", text: args.map(String).join(" ") });
  t.after(() => {
    console.error = originalError;
    console.warn = originalWarn;
  });
  return records;
}

test("happy path: creates an issue for each category and sends the expected fields", async (t) => {
  const expected = {
    subtitles: "XenaRathon/DubTitlerr-subtitles",
    app: "xenarathon/dubtitlerr",
    site: "XenaRathon/dubtitlerr.com",
  };
  for (const [category, repo] of Object.entries(expected)) {
    await t.test(category, async () => {
      const seenKeys = [];
      const env = makeEnv({
        RATE_LIMITER: {
          limit: async ({ key }) => {
            seenKeys.push(key);
            return { success: true };
          },
        },
      });
      await withMockFetch(
        async () => ghCreated(),
        async (calls) => {
          const response = await worker.fetch(
            makeRequest({
              category,
              title: "Playback issue",
              body: "The subtitle line ends early.",
              show: "One Pace",
              episode: "S01E01",
              timestamp: "12:41",
              tags: ["audio", "sync"],
              env: "Docker",
            }),
            env,
          );
          assert.equal(response.status, 201);
          assert.equal(
            response.headers.get("Access-Control-Allow-Origin"),
            ORIGIN,
          );
          assert.deepEqual(await response.json(), {
            ok: true,
            repo,
            issue_number: 42,
            issue_url: "https://github.com/XenaRathon/DubTitlerr/issues/42",
          });
          assert.equal(calls.length, 1);
          assert.equal(
            calls[0].url,
            `https://api.github.com/repos/${repo}/issues`,
          );
          assert.equal(calls[0].init.method, "POST");
          assert.equal(
            calls[0].init.headers.Authorization,
            "Bearer test-token",
          );
          assert.equal(
            calls[0].init.headers.Accept,
            "application/vnd.github+json",
          );
          assert.equal(
            calls[0].init.headers["User-Agent"],
            "dubtitlerr-feedback-worker",
          );
          const issue = JSON.parse(calls[0].init.body);
          assert.equal(issue.title, "Playback issue");
          assert.deepEqual(issue.labels, ["user-report"]);
          assert.match(issue.body, /^\*\*Show:\*\* One Pace$/m);
          assert.match(issue.body, /^\*\*Episode:\*\* S01E01$/m);
          assert.match(issue.body, /^\*\*Timestamp:\*\* 12:41$/m);
          assert.match(issue.body, /^\*\*Tags:\*\* audio, sync$/m);
          assert.match(issue.body, /^\*\*Environment:\*\* Docker$/m);
          assert.match(issue.body, /The subtitle line ends early\./);
          assert.match(
            issue.body,
            /Submitted via dubtitlerr\.com feedback form/,
          );
          assert.deepEqual(seenKeys, [`report:${CLIENT_IP}`]);
        },
      );
    });
  }
});

test("bad category returns 400 and does not call GitHub", async () => {
  await withMockFetch(
    async () => {
      throw new Error("GitHub must not be called");
    },
    async (calls) => {
      const response = await worker.fetch(
        makeRequest({ category: "other", title: "Title", body: "Body text" }),
        makeEnv(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), {
        error: "Missing category, title, or body",
      });
      assert.equal(calls.length, 0);
    },
  );
});

test("missing title, body, or category returns 400 and does not call GitHub", async () => {
  const cases = [
    { category: "app", title: "", body: "Body text" },
    { category: "app", title: "Title", body: "   " },
    { category: "app", body: "Body text" },
    { title: "Title", body: "Body text" },
  ];
  for (const payload of cases) {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(makeRequest(payload), makeEnv());
        assert.equal(response.status, 400);
        assert.deepEqual(await response.json(), {
          error: "Missing category, title, or body",
        });
        assert.equal(calls.length, 0);
      },
    );
  }
});

test("invalid JSON returns 400", async () => {
  await withMockFetch(
    async () => {
      throw new Error("GitHub must not be called");
    },
    async (calls) => {
      const response = await worker.fetch(
        makeRequest(null, { body: "{not json" }),
        makeEnv(),
      );
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { error: "Invalid JSON" });
      assert.equal(calls.length, 0);
    },
  );
});

test("route and method hardening: only POST /report is accepted", async (t) => {
  await t.test("unknown path returns 404", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(
            { category: "app", title: "T", body: "B" },
            { path: "/other" },
          ),
          makeEnv(),
        );
        assert.equal(response.status, 404);
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("GET /report returns 405 with Allow", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(null, { method: "GET" }),
          makeEnv(),
        );
        assert.equal(response.status, 405);
        assert.equal(response.headers.get("Allow"), "POST, OPTIONS");
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("OPTIONS /report returns 204 CORS preflight", async () => {
    const response = await worker.fetch(
      makeRequest(null, {
        method: "OPTIONS",
        headers: { Origin: "https://www.dubtitlerr.com" },
      }),
      makeEnv(),
    );
    assert.equal(response.status, 204);
    assert.equal(
      response.headers.get("Access-Control-Allow-Origin"),
      "https://www.dubtitlerr.com",
    );
    assert.equal(
      response.headers.get("Access-Control-Allow-Methods"),
      "POST, OPTIONS",
    );
    assert.equal(
      response.headers.get("Access-Control-Allow-Headers"),
      "Content-Type",
    );
  });

  await t.test("OPTIONS on another path returns 404", async () => {
    const response = await worker.fetch(
      makeRequest(null, { method: "OPTIONS", path: "/other" }),
      makeEnv(),
    );
    assert.equal(response.status, 404);
  });
});

test("honeypot filled returns a quiet success without calling GitHub", async (t) => {
  const records = captureConsole(t);
  await withMockFetch(
    async () => {
      throw new Error("GitHub must not be called");
    },
    async (calls) => {
      const response = await worker.fetch(
        makeRequest({
          category: "app",
          title: "Spam",
          body: "Buy things",
          honeypot: "https://spam.example",
        }),
        makeEnv(),
      );
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true });
      assert.equal(calls.length, 0);
      assert.equal(records.length, 0);
    },
  );

  await t.test("an empty honeypot is accepted", async () => {
    await withMockFetch(
      async () => ghCreated(),
      async (calls) => {
        const response = await worker.fetch(
          makeRequest({
            category: "app",
            title: "Real report",
            body: "Details",
            honeypot: "",
          }),
          makeEnv(),
        );
        assert.equal(response.status, 201);
        assert.equal(calls.length, 1);
      },
    );
  });
});

test("oversized body returns 413 before JSON parsing and does not call GitHub", async (t) => {
  await t.test(
    "large invalid JSON is rejected as too large, not invalid JSON",
    async () => {
      await withMockFetch(
        async () => {
          throw new Error("GitHub must not be called");
        },
        async (calls) => {
          const oversized = "{" + "x".repeat(20_000);
          const response = await worker.fetch(
            makeRequest(null, { body: oversized }),
            makeEnv(),
          );
          assert.equal(response.status, 413);
          assert.equal(calls.length, 0);
        },
      );
    },
  );

  await t.test(
    "declared Content-Length over the cap is rejected upfront",
    async () => {
      await withMockFetch(
        async () => {
          throw new Error("GitHub must not be called");
        },
        async (calls) => {
          const response = await worker.fetch(
            makeRequest(
              { category: "app", title: "T", body: "B" },
              { headers: { "Content-Length": "50000" } },
            ),
            makeEnv(),
          );
          assert.equal(response.status, 413);
          assert.equal(calls.length, 0);
        },
      );
    },
  );
});

test("GitHub error is logged server-side and not leaked to the browser", async (t) => {
  const records = captureConsole(t);
  const upstreamDetail = "upstream secret detail: SQLSTATE 12345";
  await withMockFetch(
    async () => new Response(upstreamDetail, { status: 500 }),
    async (calls) => {
      const response = await worker.fetch(
        makeRequest({ category: "app", title: "T", body: "B" }),
        makeEnv(),
      );
      assert.equal(response.status, 502);
      const text = await response.text();
      assert.equal(text, JSON.stringify({ error: "GitHub API error" }));
      assert.equal(text.includes(upstreamDetail), false);
      assert.equal(calls.length, 1);
      assert.ok(records.some((r) => r.text.includes(upstreamDetail)));
    },
  );

  await t.test("network failure returns the same generic 502", async () => {
    await withMockFetch(
      async () => {
        throw new Error("network down: private detail");
      },
      async () => {
        const response = await worker.fetch(
          makeRequest({ category: "app", title: "T", body: "B" }),
          makeEnv(),
        );
        assert.equal(response.status, 502);
        assert.equal(
          await response.text(),
          JSON.stringify({ error: "GitHub API error" }),
        );
      },
    );
  });
});

test("missing label retries without labels and logs that it did", async (t) => {
  const records = captureConsole(t);
  const labelError = "Validation Failed: label user-report missing";
  await withMockFetch(
    async (url, init, attempt) => {
      if (attempt === 1) {
        return new Response(
          JSON.stringify({
            message: labelError,
            errors: [
              { resource: "Label", code: "missing_field", field: "name" },
            ],
          }),
          { status: 422, headers: { "Content-Type": "application/json" } },
        );
      }
      return ghCreated();
    },
    async (calls) => {
      const response = await worker.fetch(
        makeRequest({ category: "subtitles", title: "T", body: "B" }),
        makeEnv(),
      );
      assert.equal(response.status, 201);
      assert.deepEqual(await response.json(), {
        ok: true,
        repo: "XenaRathon/DubTitlerr-subtitles",
        issue_number: 42,
        issue_url: "https://github.com/XenaRathon/DubTitlerr/issues/42",
      });
      assert.equal(calls.length, 2);
      const first = JSON.parse(calls[0].init.body);
      const second = JSON.parse(calls[1].init.body);
      assert.deepEqual(first.labels, ["user-report"]);
      assert.equal(Object.hasOwn(second, "labels"), false);
      assert.equal(second.title, first.title);
      assert.equal(second.body, first.body);
      assert.ok(records.some((r) => /without labels/i.test(r.text)));
      assert.ok(records.some((r) => r.text.includes(labelError)));
    },
  );
});

test("mentions, markdown, and HTML in user fields are neutralised", async () => {
  const malicious = {
    category: "app",
    title: "<b>@alice</b> breaks",
    body:
      "Ping @alice and @org/team. <script>alert(1)</script> " +
      "[click](https://evil.example) and **bold** and ![img](https://evil.example/x.png)",
    show: "@bob",
    episode: "<img src=x onerror=alert(1)>",
    timestamp: "12:41 @carol",
    tags: ["@dave", "<i>tag</i>"],
    env: "`code` @erin",
  };
  await withMockFetch(
    async () => ghCreated(),
    async (calls) => {
      const response = await worker.fetch(makeRequest(malicious), makeEnv());
      assert.equal(response.status, 201);
      const issue = JSON.parse(calls[0].init.body);
      for (const field of [issue.title, issue.body]) {
        assert.equal(field.includes("@alice"), false);
        assert.equal(field.includes("@bob"), false);
        assert.equal(field.includes("@org/team"), false);
        assert.equal(/@[A-Za-z0-9_]/.test(field), false);
        assert.equal(field.includes("<script"), false);
        assert.equal(field.includes("<b>"), false);
        assert.equal(field.includes("<img"), false);
        assert.equal(field.includes("<i>"), false);
        assert.equal(field.includes("[click](https://evil.example)"), false);
      }
      assert.match(issue.body, /@\u200balice/);
      assert.match(issue.body, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
      assert.match(issue.body, /\\\[click\\\]/);
    },
  );
});

test("contact is not published by default, but PUBLISH_CONTACT=true opts in", async (t) => {
  const contact = "private-contact-value";
  await t.test("default omits contact from the issue body", async () => {
    await withMockFetch(
      async () => ghCreated(),
      async (calls) => {
        const response = await worker.fetch(
          makeRequest({
            category: "site",
            title: "Contact test",
            body: "Body",
            contact,
          }),
          makeEnv(),
        );
        assert.equal(response.status, 201);
        const issue = JSON.parse(calls[0].init.body);
        assert.equal(issue.body.includes(contact), false);
        assert.equal(issue.body.includes("Contact:"), false);
      },
    );
  });

  await t.test(
    "PUBLISH_CONTACT=true includes a neutralised contact line",
    async () => {
      await withMockFetch(
        async () => ghCreated(),
        async (calls) => {
          const response = await worker.fetch(
            makeRequest({
              category: "site",
              title: "Contact test",
              body: "Body",
              contact: "private-contact-value @support",
            }),
            makeEnv({ PUBLISH_CONTACT: "true" }),
          );
          assert.equal(response.status, 201);
          const issue = JSON.parse(calls[0].init.body);
          assert.match(issue.body, /^\*\*Contact:\*\* private-contact-value/m);
          assert.equal(/@[A-Za-z0-9_]/.test(issue.body), false);
        },
      );
    },
  );
});

test("POST requires an allowed Origin and JSON Content-Type", async (t) => {
  const payload = { category: "app", title: "T", body: "B" };

  await t.test(
    "disallowed Origin with a simple Content-Type returns 403",
    async () => {
      await withMockFetch(
        async () => {
          throw new Error("GitHub must not be called");
        },
        async (calls) => {
          const response = await worker.fetch(
            makeRequest(payload, {
              origin: "https://evil.example",
              contentType: "text/plain",
            }),
            makeEnv(),
          );
          assert.equal(response.status, 403);
          assert.deepEqual(await response.json(), { error: "Forbidden" });
          assert.equal(calls.length, 0);
        },
      );
    },
  );

  await t.test("disallowed Origin with JSON returns 403", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(payload, { origin: "https://evil.example" }),
          makeEnv(),
        );
        assert.equal(response.status, 403);
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("missing Origin returns 403", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(payload, { origin: null }),
          makeEnv(),
        );
        assert.equal(response.status, 403);
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("missing Content-Type returns 415", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(payload, { contentType: null }),
          makeEnv(),
        );
        assert.equal(response.status, 415);
        assert.deepEqual(await response.json(), {
          error: "Unsupported Media Type",
        });
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("non-JSON Content-Type returns 415", async () => {
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(payload, { contentType: "text/plain" }),
          makeEnv(),
        );
        assert.equal(response.status, 415);
        assert.equal(calls.length, 0);
      },
    );
  });

  await t.test("application/json with charset is accepted", async () => {
    await withMockFetch(
      async () => ghCreated(),
      async (calls) => {
        const response = await worker.fetch(
          makeRequest(payload, {
            contentType: "application/json; charset=utf-8",
          }),
          makeEnv(),
        );
        assert.equal(response.status, 201);
        assert.equal(calls.length, 1);
      },
    );
  });
});

test("missing RATE_LIMITER fails closed unless RATE_LIMIT_DISABLED is true", async (t) => {
  const payload = { category: "app", title: "T", body: "B" };

  await t.test("missing binding returns 503 and logs a reason", async (t) => {
    const records = captureConsole(t);
    const env = makeEnv();
    delete env.RATE_LIMITER;
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(makeRequest(payload), env);
        assert.equal(response.status, 503);
        assert.deepEqual(await response.json(), {
          error: "Service unavailable",
        });
        assert.equal(calls.length, 0);
        assert.ok(records.some((r) => /RATE_LIMITER|rate limit/i.test(r.text)));
      },
    );
  });

  await t.test("RATE_LIMIT_DISABLED=true allows the request", async () => {
    const env = makeEnv({ RATE_LIMIT_DISABLED: "true" });
    delete env.RATE_LIMITER;
    await withMockFetch(
      async () => ghCreated(),
      async (calls) => {
        const response = await worker.fetch(makeRequest(payload), env);
        assert.equal(response.status, 201);
        assert.equal(calls.length, 1);
      },
    );
  });

  await t.test("RATE_LIMIT_DISABLED=false still fails closed", async () => {
    const env = makeEnv({ RATE_LIMIT_DISABLED: "false" });
    delete env.RATE_LIMITER;
    await withMockFetch(
      async () => {
        throw new Error("GitHub must not be called");
      },
      async (calls) => {
        const response = await worker.fetch(makeRequest(payload), env);
        assert.equal(response.status, 503);
        assert.equal(calls.length, 0);
      },
    );
  });
});

test("per-IP rate limit returns 429 and uses the CF-Connecting-IP key", async () => {
  const keys = [];
  const env = makeEnv({
    RATE_LIMITER: {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: false };
      },
    },
  });
  await withMockFetch(
    async () => {
      throw new Error("GitHub must not be called");
    },
    async (calls) => {
      const response = await worker.fetch(
        makeRequest({ category: "app", title: "T", body: "B" }),
        env,
      );
      assert.equal(response.status, 429);
      assert.deepEqual(await response.json(), { error: "Too many requests" });
      assert.equal(calls.length, 0);
      assert.deepEqual(keys, [`report:${CLIENT_IP}`]);
    },
  );
});
