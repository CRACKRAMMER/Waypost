import {
  FALLBACK_BRANDING,
  sanitizeSafeUrl,
  type AppAccent,
  type AppPublicMeta,
  type BackgroundPreset,
  type LocalizedText,
  type PortalPayload,
  type PublicApp,
  type PublicBranding,
  type ResolvedLang,
  type SiteConfig
} from "../shared/portal";
import {
  APP_CSS,
  APP_CSS_PATH,
  APP_JS,
  APP_JS_PATH,
  BOOT_SCRIPT_CSP_HASH,
  FAVICON_SVG,
  ICON_SVG
} from "./generated-assets";
import { renderPortalHTML } from "./render";

export interface Env {
  CITADEL_ORIGIN?: string;
  SITE_URL?: string;
  SITE_NAME?: string;
  CONTACT_GITHUB_URL?: string;
  CONTACT_EMAIL?: string;
  HERO_HEADLINE_ZH?: string;
  HERO_HEADLINE_EN?: string;
  HERO_SUBTITLE_ZH?: string;
  HERO_SUBTITLE_EN?: string;
  HERO_TAGS_ZH?: string;
  HERO_TAGS_EN?: string;
  FOOTER_TAGLINE_ZH?: string;
  FOOTER_TAGLINE_EN?: string;
}

interface CachedUpstreamPortal {
  branding: PublicBranding;
  apps: PublicApp[];
  source: "citadel" | "fallback";
  fetched_at: string;
}

const ALLOWED_BG = new Set<BackgroundPreset>([
  "minimal",
  "orbital",
  "aurora",
  "dotgrid",
  "mesh",
  "custom"
]);

const ALLOWED_ACCENT = new Set<AppAccent>(["blue", "violet", "teal", "slate"]);

const MAX_UPSTREAM_JSON_BYTES = 256 * 1024;

function sanitizeCitadelOrigin(raw: unknown): string {
  const safe = sanitizeSafeUrl(raw);
  if (!safe.startsWith("http")) return "";
  try {
    const parsed = new URL(safe);
    if (parsed.protocol === "https:") return parsed.origin;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return parsed.origin;
    }
    return "";
  } catch {
    return "";
  }
}

function sanitizeEmail(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 120) return "";
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(trimmed) ? trimmed : "";
}

function parseTagList(raw: string | undefined): string[] | undefined {
  if (!raw) return undefined;
  const items = raw
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  return items.length > 0 ? items : undefined;
}

function localizedFromEnv(zh?: string, en?: string): LocalizedText | undefined {
  const z = zh?.trim() || "";
  const e = en?.trim() || "";
  if (!z && !e) return undefined;
  return { ...(z ? { zh: z } : {}), ...(e ? { en: e } : {}) };
}

function extractGithubLabel(githubUrl: string): string {
  try {
    const u = new URL(githubUrl);
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length > 0) return `@${parts[0]}`;
    return u.host;
  } catch {
    return "";
  }
}

export function buildSiteConfig(env: Env, requestUrl: URL): SiteConfig {
  const safeSiteUrl = sanitizeSafeUrl(env.SITE_URL);
  const canonicalUrl = safeSiteUrl.startsWith("http")
    ? safeSiteUrl.endsWith("/")
      ? safeSiteUrl
      : `${safeSiteUrl}/`
    : `${requestUrl.origin}/`;

  let canonicalHost = requestUrl.host;
  try {
    canonicalHost = new URL(canonicalUrl).host;
  } catch {
    // keep request host
  }

  const rawGithub = sanitizeSafeUrl(env.CONTACT_GITHUB_URL);
  const githubUrl = rawGithub.startsWith("http") ? rawGithub : "";
  const email = sanitizeEmail(env.CONTACT_EMAIL);

  const heroTagsZh = parseTagList(env.HERO_TAGS_ZH);
  const heroTagsEn = parseTagList(env.HERO_TAGS_EN);

  return {
    canonicalUrl,
    canonicalHost,
    githubUrl,
    githubLabel: githubUrl ? extractGithubLabel(githubUrl) : "",
    email,
    heroHeadline: localizedFromEnv(env.HERO_HEADLINE_ZH, env.HERO_HEADLINE_EN),
    heroSubtitle: localizedFromEnv(env.HERO_SUBTITLE_ZH, env.HERO_SUBTITLE_EN),
    heroTags:
      heroTagsZh || heroTagsEn
        ? { ...(heroTagsZh ? { zh: heroTagsZh } : {}), ...(heroTagsEn ? { en: heroTagsEn } : {}) }
        : undefined,
    footerTagline: localizedFromEnv(env.FOOTER_TAGLINE_ZH, env.FOOTER_TAGLINE_EN)
  };
}

function resolveFallbackBranding(env: Env): PublicBranding {
  const siteName = env.SITE_NAME?.trim().slice(0, 40);
  if (!siteName) return FALLBACK_BRANDING;
  return { ...FALLBACK_BRANDING, name: siteName };
}

function sanitizeBranding(
  raw: Partial<PublicBranding> | null,
  fallback: PublicBranding,
  citadelOrigin: string
): PublicBranding {
  if (!raw || typeof raw !== "object") return fallback;
  const bgImage = resolveOriginAssetUrl(raw.background_image_url, citadelOrigin);
  const rawBg =
    typeof raw.default_background === "string"
      ? (raw.default_background.trim().toLowerCase() as BackgroundPreset)
      : "";
  const defaultBg: BackgroundPreset =
    rawBg && ALLOWED_BG.has(rawBg) && (rawBg !== "custom" || bgImage !== "")
      ? rawBg
      : bgImage
        ? "custom"
        : fallback.default_background;

  return {
    name:
      typeof raw.name === "string" && raw.name.trim()
        ? raw.name.trim().slice(0, 40)
        : fallback.name,
    mark: typeof raw.mark === "string" ? raw.mark.trim().slice(0, 12) : "",
    logo_url: resolveOriginAssetUrl(raw.logo_url, citadelOrigin),
    icon_url: resolveOriginAssetUrl(raw.icon_url, citadelOrigin) || fallback.icon_url,
    favicon_url: resolveOriginAssetUrl(raw.favicon_url, citadelOrigin) || fallback.favicon_url,
    subtitle:
      typeof raw.subtitle === "string" && raw.subtitle.trim()
        ? raw.subtitle.trim().slice(0, 80)
        : fallback.subtitle,
    default_background: defaultBg,
    background_image_url: bgImage
  };
}

function sanitizeLocalized(raw: unknown, maxLen: number): LocalizedText | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const rec = raw as Record<string, unknown>;
  const zh = typeof rec.zh === "string" ? rec.zh.trim().slice(0, maxLen) : "";
  const en = typeof rec.en === "string" ? rec.en.trim().slice(0, maxLen) : "";
  if (!zh && !en) return undefined;
  return { ...(zh ? { zh } : {}), ...(en ? { en } : {}) };
}

function sanitizePublicMeta(raw: unknown): AppPublicMeta | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const rec = raw as Record<string, unknown>;
  const title = sanitizeLocalized(rec.title, 80);
  const tag = sanitizeLocalized(rec.tag, 40);
  const description = sanitizeLocalized(rec.description, 240);
  const rawAccent = typeof rec.accent === "string" ? rec.accent.trim().toLowerCase() : "";
  const accent = ALLOWED_ACCENT.has(rawAccent as AppAccent) ? (rawAccent as AppAccent) : undefined;
  if (!title && !tag && !description && !accent) return undefined;
  return {
    ...(title ? { title } : {}),
    ...(tag ? { tag } : {}),
    ...(description ? { description } : {}),
    ...(accent ? { accent } : {})
  };
}

function resolveOriginAssetUrl(raw: unknown, citadelOrigin: string): string {
  const safe = sanitizeSafeUrl(raw);
  if (!safe) return "";
  if (safe.startsWith("/") && citadelOrigin) {
    return `${citadelOrigin.replace(/\/+$/, "")}${safe}`;
  }
  return safe;
}

function sanitizeApps(raw: unknown, citadelOrigin: string): PublicApp[] {
  if (!Array.isArray(raw)) return [];
  const out: PublicApp[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const appId = typeof rec.app_id === "string" ? rec.app_id.trim() : "";
    const name = typeof rec.name === "string" ? rec.name.trim() : "";
    const pubUrl = sanitizeSafeUrl(rec.public_url);
    if (!appId || !name || !pubUrl.startsWith("http")) continue;
    const sortOrder = typeof rec.sort_order === "number" && Number.isFinite(rec.sort_order) ? rec.sort_order : 0;
    const publicMeta = sanitizePublicMeta(rec.public_meta);
    out.push({
      app_id: appId.slice(0, 64),
      name: name.slice(0, 80),
      description: typeof rec.description === "string" ? rec.description.trim().slice(0, 240) : "",
      icon_url: resolveOriginAssetUrl(rec.icon_url, citadelOrigin),
      public_url: pubUrl,
      sort_order: sortOrder,
      ...(publicMeta ? { public_meta: publicMeta } : {})
    });
  }
  out.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.app_id.localeCompare(b.app_id));
  return out;
}

async function readBoundedJson<T>(res: Response, maxBytes: number): Promise<T | null> {
  const cl = Number.parseInt(res.headers.get("Content-Length") || "", 10);
  if (Number.isFinite(cl) && cl > maxBytes) {
    await res.body?.cancel();
    return null;
  }
  if (!res.body) {
    const text = await res.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder().decode(merged);
  return JSON.parse(text) as T;
}

async function fetchPortalFromCitadel(
  citadelOrigin: string,
  fallbackBranding: PublicBranding
): Promise<CachedUpstreamPortal> {
  const base = citadelOrigin.replace(/\/+$/, "");
  if (!base) {
    return {
      branding: fallbackBranding,
      apps: [],
      source: "fallback",
      fetched_at: new Date().toISOString()
    };
  }

  const headers = {
    Accept: "application/json",
    "User-Agent": "Waypost-Portal-Worker/1.1"
  };

  try {
    const [brandRes, appsRes] = await Promise.all([
      fetch(`${base}/api/v1/public/branding`, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(4500)
      }),
      fetch(`${base}/api/v1/public/apps`, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(4500)
      })
    ]);

    let branding = fallbackBranding;
    let apps: PublicApp[] = [];
    let liveHits = 0;

    if (brandRes.ok) {
      const brandJson = await readBoundedJson<Partial<PublicBranding>>(
        brandRes,
        MAX_UPSTREAM_JSON_BYTES
      );
      if (brandJson) {
        branding = sanitizeBranding(brandJson, fallbackBranding, base);
        liveHits += 1;
      }
    } else {
      await brandRes.body?.cancel();
    }

    if (appsRes.ok) {
      const appsJson = await readBoundedJson<{ apps?: unknown }>(
        appsRes,
        MAX_UPSTREAM_JSON_BYTES
      );
      if (appsJson) {
        apps = sanitizeApps(appsJson.apps, base);
        liveHits += 1;
      }
    } else {
      await appsRes.body?.cancel();
    }

    return {
      branding,
      apps,
      source: liveHits > 0 ? "citadel" : "fallback",
      fetched_at: new Date().toISOString()
    };
  } catch (err) {
    console.error(JSON.stringify({ event: "citadel_fetch_fallback", error: String(err) }));
    return {
      branding: fallbackBranding,
      apps: [],
      source: "fallback",
      fetched_at: new Date().toISOString()
    };
  }
}

async function getCachedPortal(
  env: Env,
  ctx: ExecutionContext,
  requestUrl: URL
): Promise<PortalPayload> {
  const citadelOrigin = sanitizeCitadelOrigin(env.CITADEL_ORIGIN);
  const fallbackBranding = resolveFallbackBranding(env);
  const site = buildSiteConfig(env, requestUrl);

  if (!citadelOrigin) {
    return {
      branding: fallbackBranding,
      apps: [],
      site,
      source: "fallback",
      fetched_at: new Date().toISOString()
    };
  }

  const cacheKey = new Request(
    `https://waypost-edge-cache.internal/portal/v4?origin=${encodeURIComponent(citadelOrigin)}`
  );
  const cache = caches.default;

  const cached = await cache.match(cacheKey);
  if (cached) {
    try {
      const data = (await cached.json()) as CachedUpstreamPortal;
      return { ...data, site };
    } catch {
      // ignore corrupted cache entry
    }
  }

  const fresh = await fetchPortalFromCitadel(citadelOrigin, fallbackBranding);
  const ttl = fresh.source === "citadel" ? 60 : 15;
  const cacheResp = new Response(JSON.stringify(fresh), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${ttl}`
    }
  });
  ctx.waitUntil(cache.put(cacheKey, cacheResp));
  return { ...fresh, site };
}

function detectRequestLang(request: Request): ResolvedLang {
  const al = (request.headers.get("Accept-Language") || "").toLowerCase();
  if (!al) return "zh";
  for (const part of al.split(",")) {
    const tag = part.split(";")[0]?.trim() || "";
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("en")) return "en";
  }
  return "zh";
}

const WAYPOST_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' ${BOOT_SCRIPT_CSP_HASH}`,
  "style-src 'self'",
  "img-src 'self' https: data:",
  "font-src 'self' data:",
  "connect-src 'self'"
].join("; ");

function securityHeaders(contentType: string, cacheControl: string): Headers {
  return new Headers({
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Strict-Transport-Security": "max-age=31536000",
    "Content-Security-Policy": WAYPOST_CSP
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method !== "GET" && request.method !== "HEAD") {
      const headers = securityHeaders("application/json; charset=utf-8", "no-store");
      headers.set("Allow", "GET, HEAD");
      return new Response(JSON.stringify({ error: "method_not_allowed" }), {
        status: 405,
        headers
      });
    }

    const isHead = request.method === "HEAD";

    if (pathname === APP_CSS_PATH) {
      return new Response(isHead ? null : APP_CSS, {
        status: 200,
        headers: securityHeaders("text/css; charset=utf-8", "public, max-age=31536000, immutable")
      });
    }

    if (pathname === APP_JS_PATH) {
      return new Response(isHead ? null : APP_JS, {
        status: 200,
        headers: securityHeaders(
          "application/javascript; charset=utf-8",
          "public, max-age=31536000, immutable"
        )
      });
    }

    if (pathname === "/favicon.svg") {
      return new Response(isHead ? null : FAVICON_SVG, {
        status: 200,
        headers: securityHeaders("image/svg+xml; charset=utf-8", "public, max-age=86400")
      });
    }

    if (pathname === "/icon.svg") {
      return new Response(isHead ? null : ICON_SVG, {
        status: 200,
        headers: securityHeaders("image/svg+xml; charset=utf-8", "public, max-age=86400")
      });
    }

    if (pathname === "/robots.txt") {
      return new Response(isHead ? null : "User-agent: *\nAllow: /\n", {
        status: 200,
        headers: securityHeaders("text/plain; charset=utf-8", "public, max-age=86400")
      });
    }

    if (pathname === "/api/portal") {
      const portal = await getCachedPortal(env, ctx, url);
      return new Response(isHead ? null : JSON.stringify(portal), {
        status: 200,
        headers: securityHeaders(
          "application/json; charset=utf-8",
          "public, max-age=60, stale-while-revalidate=300"
        )
      });
    }

    if (pathname === "/" || pathname === "/index.html") {
      const portal = await getCachedPortal(env, ctx, url);
      const lang = detectRequestLang(request);
      const html = renderPortalHTML(portal, { cssPath: APP_CSS_PATH, jsPath: APP_JS_PATH }, lang);
      const headers = securityHeaders(
        "text/html; charset=utf-8",
        "public, max-age=60, stale-while-revalidate=300"
      );
      headers.set("Vary", "Accept-Language");
      return new Response(isHead ? null : html, { status: 200, headers });
    }

    return new Response("Not Found", {
      status: 404,
      headers: securityHeaders("text/plain; charset=utf-8", "no-store")
    });
  }
} satisfies ExportedHandler<Env>;
