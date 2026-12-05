import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import worker from "../dist-worker/index.js";

function createMockCache() {
  const store = new Map();
  return {
    async match(req) {
      const key = typeof req === "string" ? req : req.url;
      const entry = store.get(key);
      return entry ? entry.clone() : undefined;
    },
    async put(req, res) {
      const key = typeof req === "string" ? req : req.url;
      store.set(key, res.clone());
    }
  };
}

function mockCtx() {
  const pending = [];
  return {
    waitUntil(p) {
      pending.push(Promise.resolve(p));
    },
    passThroughOnException() {},
    async flush() {
      await Promise.all(pending);
    }
  };
}

test("SSR renders fallback empty state without personal data when unconfigured", async () => {
  globalThis.caches = { default: createMockCache() };
  const ctx = mockCtx();
  const res = await worker.fetch(new Request("https://portal.example.com/"), {}, ctx);
  await ctx.flush();

  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Frame-Options"), "DENY");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.match(res.headers.get("Strict-Transport-Security") || "", /max-age=31536000/);
  const csp = res.headers.get("Content-Security-Policy") || "";
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /'unsafe-inline'/, "CSP must not allow unsafe-inline in script-src or style-src");
  assert.equal(res.headers.get("Cross-Origin-Opener-Policy"), "same-origin");
  const html = await res.text();
  const inlineScriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(inlineScriptMatch, "expected boot inline script in SSR HTML");
  const expectedHash = `'sha256-${createHash("sha256").update(inlineScriptMatch[1]).digest("base64")}'`;
  assert.ok(csp.includes(expectedHash), `CSP must include exact boot script hash ${expectedHash}, got ${csp}`);
  assert.match(html, /<title>Waypost · 个人数字空间<\/title>/);
  assert.match(html, /bento-empty-card/);
  assert.doesNotMatch(html, /bento-connect-card/);
  assert.doesNotMatch(html, /footer-contact-pills/);
  assert.doesNotMatch(html, /mailto:|github\.com/i);
});

test("SSR renders 3-column equal grid for 3 apps, bilingual metadata, and footer contact pills", async () => {
  globalThis.caches = { default: createMockCache() };
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/api/v1/public/branding")) {
      return new Response(
        JSON.stringify({
          name: "Orbit",
          default_background: "orbital",
          icon_url: "/brand/icon.svg"
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.endsWith("/api/v1/public/apps")) {
      return new Response(
        JSON.stringify({
          apps: [
            {
              app_id: "notes",
              name: "Notes",
              description: "Default notes",
              public_url: "https://notes.example.com",
              sort_order: 10,
              public_meta: {
                accent: "blue",
                title: { zh: "笔记空间", en: "Notes Studio" },
                tag: { zh: "写作", en: "Writing" },
                description: { zh: "中文笔记说明", en: "English notes summary" }
              }
            },
            {
              app_id: "arcade",
              name: "Arcade",
              description: "Web games",
              public_url: "https://play.example.com",
              sort_order: 20,
              public_meta: { accent: "violet", tag: { zh: "游戏", en: "Games" } }
            },
            {
              app_id: "reader",
              name: "Reader",
              description: "Book sync",
              public_url: "https://read.example.com",
              sort_order: 30,
              public_meta: { accent: "teal", tag: { zh: "阅读", en: "Reading" } }
            }
          ]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response("not found", { status: 404 });
  };

  try {
    const env = {
      CITADEL_ORIGIN: "https://auth.example.com",
      SITE_URL: "https://example.com",
      CONTACT_GITHUB_URL: "https://github.com/example-org",
      CONTACT_EMAIL: "hello@example.com"
    };

    const ctxZh = mockCtx();
    const resZh = await worker.fetch(new Request("https://example.com/"), env, ctxZh);
    await ctxZh.flush();
    assert.equal(resZh.status, 200);
    const htmlZh = await resZh.text();
    assert.match(htmlZh, /<title>Orbit · 个人数字空间<\/title>/);
    assert.match(htmlZh, /笔记空间/);
    assert.match(htmlZh, /中文笔记说明/);
    const spanMatches = htmlZh.match(/class="bento-card-link" data-span="2"/g) || [];
    assert.equal(spanMatches.length, 3, "3 apps must use equal span=2 columns on desktop");
    assert.doesNotMatch(htmlZh, /bento-connect-card/);
    assert.match(htmlZh, /footer-contact-pill/);
    assert.match(htmlZh, /https:\/\/github\.com\/example-org/);
    assert.match(htmlZh, /mailto:hello@example\.com/);

    const ctxEn = mockCtx();
    const resEn = await worker.fetch(
      new Request("https://example.com/", {
        headers: { "Accept-Language": "en-US,en;q=0.9" }
      }),
      env,
      ctxEn
    );
    await ctxEn.flush();
    const htmlEn = await resEn.text();
    assert.match(htmlEn, /<html lang="en" data-citadel-bg="orbital">/);
    assert.match(htmlEn, /Notes Studio/);
    assert.match(htmlEn, /English notes summary/);

    const ctxApi = mockCtx();
    const resApi = await worker.fetch(new Request("https://example.com/api/portal"), env, ctxApi);
    await ctxApi.flush();
    assert.equal(resApi.status, 200);
    const apiJson = await resApi.json();
    assert.equal(apiJson.source, "citadel");
    assert.equal(apiJson.apps.length, 3);
    assert.equal(apiJson.apps[0].app_id, "notes");
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("Worker enforces method and static asset routes", async () => {
  globalThis.caches = { default: createMockCache() };
  const ctx = mockCtx();
  const postRes = await worker.fetch(
    new Request("https://example.com/", { method: "POST" }),
    {},
    ctx
  );
  assert.equal(postRes.status, 405);
  assert.equal(postRes.headers.get("Allow"), "GET, HEAD");

  const robotsRes = await worker.fetch(new Request("https://example.com/robots.txt"), {}, ctx);
  assert.equal(robotsRes.status, 200);
  assert.match(await robotsRes.text(), /Allow: \//);

  const favRes = await worker.fetch(new Request("https://example.com/favicon.svg"), {}, ctx);
  assert.equal(favRes.status, 200);
  assert.match(favRes.headers.get("Content-Type") || "", /image\/svg\+xml/);

  const notFound = await worker.fetch(new Request("https://example.com/unknown"), {}, ctx);
  assert.equal(notFound.status, 404);
});

test("Security hardening rejects CSS injection, userinfo URLs, mailto header injection, and resolves relative branding assets", async () => {
  globalThis.caches = { default: createMockCache() };
  const origFetch = globalThis.fetch;

  // 1. Malicious CSS injection payload in background_image_url & unsafe URLs
  globalThis.fetch = async (input, init) => {
    assert.equal(init?.redirect, "manual", "Worker must use redirect: manual for Cloudflare Workers compatibility");
    const url = String(input);
    if (url.endsWith("/api/v1/public/branding")) {
      return new Response(
        JSON.stringify({
          name: "SecureTest",
          default_background: "custom",
          background_image_url: "https://cdn.example.com/bg.jpg');background:red;("
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.endsWith("/api/v1/public/apps")) {
      return new Response(
        JSON.stringify({
          apps: [
            {
              app_id: "evil-js",
              name: "EvilJS",
              public_url: "javascript:alert(1)"
            },
            {
              app_id: "evil-userinfo",
              name: "EvilUserinfo",
              public_url: "https://user:pass@evil.example/app"
            },
            {
              app_id: "good-app",
              name: "GoodApp",
              public_url: "https://good.example.com/app",
              icon_url: "/icons/good.svg"
            }
          ]
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response("not found", { status: 404 });
  };

  try {
    const env = {
      CITADEL_ORIGIN: "https://auth.example.com/ignored-path?x=1",
      CONTACT_GITHUB_URL: "https://user:pass@github.com/evil",
      CONTACT_EMAIL: "user@example.com?subject=injected"
    };
    const ctx = mockCtx();
    const res = await worker.fetch(new Request("https://example.com/"), env, ctx);
    await ctx.flush();
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.doesNotMatch(html, /style=/, "SSR HTML must not emit inline style attributes");
    assert.doesNotMatch(html, /background:red/);
    assert.doesNotMatch(html, /javascript:/i);
    assert.doesNotMatch(html, /evil-userinfo/);
    assert.doesNotMatch(html, /mailto:/i);
    assert.doesNotMatch(html, /github\.com/i);
    assert.match(html, /data-citadel-bg="orbital"/, "Rejected custom bg must fall back to orbital");
    assert.match(html, /https:\/\/auth\.example\.com\/icons\/good\.svg/);

    // 2. Valid relative background_image_url resolves against CITADEL_ORIGIN without inline style=
    globalThis.caches = { default: createMockCache() };
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/api/v1/public/branding")) {
        return new Response(
          JSON.stringify({
            name: "RelBg",
            default_background: "custom",
            background_image_url: "/assets/wallpaper.webp"
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/api/v1/public/apps")) {
        return new Response(JSON.stringify({ apps: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return new Response("not found", { status: 404 });
    };

    const ctx2 = mockCtx();
    const apiRes = await worker.fetch(new Request("https://example.com/api/portal"), env, ctx2);
    await ctx2.flush();
    const apiJson = await apiRes.json();
    assert.equal(apiJson.branding.default_background, "custom");
    assert.equal(apiJson.branding.background_image_url, "https://auth.example.com/assets/wallpaper.webp");

    const ctx3 = mockCtx();
    const htmlRes = await worker.fetch(new Request("https://example.com/"), env, ctx3);
    await ctx3.flush();
    const html2 = await htmlRes.text();
    assert.doesNotMatch(html2, /style=/, "Custom background must be applied via CSSOM, not inline style attr");
    assert.match(html2, /waypost-backdrop-image/);
  } finally {
    globalThis.fetch = origFetch;
  }
});
