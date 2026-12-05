export type BackgroundPreset = "minimal" | "orbital" | "aurora" | "dotgrid" | "mesh" | "custom";
export type ResolvedLang = "zh" | "en";
export type AppAccent = "blue" | "violet" | "teal" | "slate";

const UNSAFE_URL_CHARS_RE = /[\u0000-\u001f\u007f\s'"()\\;<>]/;

export function sanitizeSafeUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512 || UNSAFE_URL_CHARS_RE.test(trimmed)) return "";
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return "";
    try {
      const parsed = new URL(trimmed, "https://invalid.local");
      if (parsed.origin !== "https://invalid.local") return "";
      const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      if (!normalized.startsWith("/") || normalized.startsWith("//") || UNSAFE_URL_CHARS_RE.test(normalized)) {
        return "";
      }
      return normalized;
    } catch {
      return "";
    }
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    if (parsed.username || parsed.password) return "";
    const out = parsed.toString();
    if (out.length > 512 || UNSAFE_URL_CHARS_RE.test(out)) return "";
    return out;
  } catch {
    return "";
  }
}

export function toSafeCssUrl(raw: unknown): string {
  const safe = sanitizeSafeUrl(raw);
  if (!safe) return "";
  return `url("${safe}")`;
}

export interface LocalizedText {
  zh?: string;
  en?: string;
}

export interface AppPublicMeta {
  title?: LocalizedText;
  tag?: LocalizedText;
  description?: LocalizedText;
  accent?: AppAccent | "";
}

export interface PublicBranding {
  name: string;
  mark: string;
  logo_url: string;
  icon_url: string;
  favicon_url: string;
  subtitle: string;
  default_background: BackgroundPreset;
  background_image_url: string;
}

export interface PublicApp {
  app_id: string;
  name: string;
  description?: string;
  icon_url?: string;
  public_url: string;
  sort_order?: number;
  public_meta?: AppPublicMeta;
}

export interface SiteConfig {
  canonicalUrl: string;
  canonicalHost: string;
  githubUrl: string;
  githubLabel: string;
  email: string;
  heroHeadline?: LocalizedText;
  heroSubtitle?: LocalizedText;
  heroTags?: { zh?: string[]; en?: string[] };
  footerTagline?: LocalizedText;
}

export interface PortalPayload {
  branding: PublicBranding;
  apps: PublicApp[];
  site: SiteConfig;
  source: "citadel" | "fallback";
  fetched_at: string;
}

export const BUILT_IN_BACKGROUNDS: readonly BackgroundPreset[] = [
  "minimal",
  "orbital",
  "aurora",
  "dotgrid",
  "mesh"
] as const;

export const ACCENT_CYCLE: readonly AppAccent[] = ["blue", "violet", "teal", "slate"] as const;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  canonicalUrl: "",
  canonicalHost: "",
  githubUrl: "",
  githubLabel: "",
  email: ""
};

export const FALLBACK_BRANDING: PublicBranding = {
  name: "Waypost",
  mark: "",
  logo_url: "",
  icon_url: "/icon.svg",
  favicon_url: "/favicon.svg",
  subtitle: "Personal Digital Space",
  default_background: "orbital",
  background_image_url: ""
};

export const I18N_ZH = {
  "site.title": "{brand} · 个人数字空间",
  "hero.eyebrow": "{brand} · 个人数字空间",
  "hero.headline": "构建、记录、探索。",
  "hero.subtitle": "由 Citadel 统一连接的自托管个人数字空间，汇聚在线应用与长期创作。",
  "hero.tag.systems": "系统与工具",
  "hero.tag.web": "Web 体验",
  "hero.tag.selfhosted": "自托管生态",

  "section.ecosystem": "在线空间",
  "card.visit": "前往访问",
  "card.liveSync": "已同步",
  "app.generic.tag": "在线空间",
  "empty.title": "暂无已公开的在线空间",
  "empty.desc": "在 Citadel 控制台为应用配置公开地址并开启门户展示后，将自动同步至此。",

  "footer.tagline": "以星环相连的个人数字坐标。",
  "footer.contactAria": "联系方式",
  "footer.github": "GitHub",
  "footer.email": "邮件联系",

  "pref.appearance": "外观",
  "pref.appearanceGroup": "选择外观主题",
  "pref.themeSection": "主题模式",
  "pref.backgroundSection": "背景风格",
  "pref.backgroundGroup": "选择背景风格",
  "pref.bg.defaultBadge": "默认",
  "pref.bg.minimal": "极简纯色",
  "pref.bg.orbital": "星环几何",
  "pref.bg.aurora": "极光光晕",
  "pref.bg.dotgrid": "精密点阵",
  "pref.bg.mesh": "柔和流光",
  "pref.bg.custom": "站点壁纸",
  "pref.theme.system": "跟随系统",
  "pref.theme.light": "浅色",
  "pref.theme.dark": "深色",
  "pref.theme.lightFull": "浅色模式",
  "pref.theme.darkFull": "深色模式",
  "pref.theme.currentLight": "当前浅色",
  "pref.theme.currentDark": "当前深色",
  "pref.language": "语言",
  "pref.languageGroup": "选择界面语言",
  "pref.lang.system": "跟随系统",
  "pref.lang.zh": "简体中文",
  "pref.lang.en": "English",
  "pref.lang.shortZh": "中文",
  "pref.lang.shortEn": "EN"
} as const;

export type TranslationKey = keyof typeof I18N_ZH;

export const I18N_EN: Record<TranslationKey, string> = {
  "site.title": "{brand} · Personal Digital Space",
  "hero.eyebrow": "{brand} · Digital Waypost",
  "hero.headline": "Build, Write, Explore.",
  "hero.subtitle":
    "A self-hosted personal ecosystem unified by Citadel for web applications, notes, and everyday tools.",
  "hero.tag.systems": "Systems & Tools",
  "hero.tag.web": "Web Craft",
  "hero.tag.selfhosted": "Self-Hosted",

  "section.ecosystem": "Spaces",
  "card.visit": "Open",
  "card.liveSync": "Live",
  "app.generic.tag": "Web Space",
  "empty.title": "No public spaces available yet",
  "empty.desc":
    "Configure a public URL and enable portal visibility for an app in Citadel to display it here.",

  "footer.tagline": "A personal waypoint across connected digital spaces.",
  "footer.contactAria": "Contact links",
  "footer.github": "GitHub",
  "footer.email": "Email",

  "pref.appearance": "Theme",
  "pref.appearanceGroup": "Choose appearance theme",
  "pref.themeSection": "Theme",
  "pref.backgroundSection": "Background",
  "pref.backgroundGroup": "Choose background style",
  "pref.bg.defaultBadge": "Default",
  "pref.bg.minimal": "Minimal",
  "pref.bg.orbital": "Orbital",
  "pref.bg.aurora": "Aurora",
  "pref.bg.dotgrid": "Dot Grid",
  "pref.bg.mesh": "Soft Mesh",
  "pref.bg.custom": "Wallpaper",
  "pref.theme.system": "System",
  "pref.theme.light": "Light",
  "pref.theme.dark": "Dark",
  "pref.theme.lightFull": "Light",
  "pref.theme.darkFull": "Dark",
  "pref.theme.currentLight": "Currently light",
  "pref.theme.currentDark": "Currently dark",
  "pref.language": "Language",
  "pref.languageGroup": "Choose interface language",
  "pref.lang.system": "System",
  "pref.lang.zh": "简体中文",
  "pref.lang.en": "English",
  "pref.lang.shortZh": "中文",
  "pref.lang.shortEn": "EN"
};

export function translate(
  lang: ResolvedLang,
  key: TranslationKey,
  vars?: Record<string, string>
): string {
  const dict = lang === "en" ? I18N_EN : I18N_ZH;
  let text: string = dict[key] ?? I18N_ZH[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, v);
    }
  }
  return text;
}

export function pickLocalized(
  text: LocalizedText | undefined,
  lang: ResolvedLang,
  fallback: string
): string {
  if (!text) return fallback;
  const primary = lang === "en" ? text.en : text.zh;
  if (primary && primary.trim()) return primary.trim();
  const secondary = lang === "en" ? text.zh : text.en;
  if (secondary && secondary.trim()) return secondary.trim();
  return fallback;
}

export function resolveAppDisplay(
  app: PublicApp,
  index: number,
  lang: ResolvedLang
): { title: string; tag: string; desc: string; accent: AppAccent } {
  const meta = app.public_meta;
  const accent: AppAccent =
    meta?.accent === "blue" ||
    meta?.accent === "violet" ||
    meta?.accent === "teal" ||
    meta?.accent === "slate"
      ? meta.accent
      : ACCENT_CYCLE[index % ACCENT_CYCLE.length];
  return {
    title: pickLocalized(meta?.title, lang, app.name),
    tag: pickLocalized(meta?.tag, lang, translate(lang, "app.generic.tag")),
    desc: pickLocalized(meta?.description, lang, app.description || ""),
    accent
  };
}

export function resolveSiteCopy(
  site: SiteConfig | undefined,
  lang: ResolvedLang,
  brand: string
): {
  heroHeadline: string;
  heroSubtitle: string;
  heroTags: string[];
  footerTagline: string;
} {
  const defaultTags = [
    translate(lang, "hero.tag.systems"),
    translate(lang, "hero.tag.web"),
    translate(lang, "hero.tag.selfhosted")
  ];
  const rawTags = lang === "en" ? site?.heroTags?.en ?? site?.heroTags?.zh : site?.heroTags?.zh ?? site?.heroTags?.en;
  const heroTags = rawTags && rawTags.length > 0 ? rawTags : defaultTags;

  return {
    heroHeadline: pickLocalized(site?.heroHeadline, lang, translate(lang, "hero.headline", { brand })),
    heroSubtitle: pickLocalized(site?.heroSubtitle, lang, translate(lang, "hero.subtitle", { brand })),
    heroTags,
    footerTagline: pickLocalized(site?.footerTagline, lang, translate(lang, "footer.tagline", { brand }))
  };
}

/**
 * Computes deterministic 6-column desktop spans for pure app grids (never uses dense packing).
 * - 1 app:  [6]
 * - 2 apps: [3, 3]
 * - 3 apps: [2, 2, 2] (3 equal columns on desktop)
 * - 4 apps: [3, 3, 3, 3] (2x2 on desktop)
 * - 5+ apps: rows of 3 (span 2) with trailing 2-col pairs (span 3) so every row fills 6 tracks cleanly.
 */
export function computeBentoSpans(appCount: number): number[] {
  if (appCount <= 0) return [];
  if (appCount === 1) return [6];
  if (appCount === 2) return [3, 3];
  if (appCount === 3) return [2, 2, 2];
  if (appCount === 4) return [3, 3, 3, 3];
  const rem = appCount % 3;
  if (rem === 0) return Array(appCount).fill(2);
  if (rem === 2) return [...Array(appCount - 2).fill(2), 3, 3];
  return [...Array(appCount - 4).fill(2), 3, 3, 3, 3];
}
