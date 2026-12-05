import {
  BUILT_IN_BACKGROUNDS,
  computeBentoSpans,
  resolveAppDisplay,
  resolveSiteCopy,
  translate,
  type AppAccent,
  type BackgroundPreset,
  type PortalPayload,
  type PublicApp,
  type ResolvedLang,
  type TranslationKey
} from "../shared/portal";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeInlineJSON(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function extractHost(urlStr: string): string {
  try {
    return new URL(urlStr).host;
  } catch {
    return urlStr;
  }
}

function renderFallbackIcon(): string {
  return '<svg class="fallback-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>';
}

function renderCardMotif(accent: AppAccent): string {
  if (accent === "violet") {
    return '<svg aria-hidden="true" viewBox="0 0 180 120" fill="none" class="bento-motif-svg"><polygon points="90,16 146,48 146,92 90,110 34,92 34,48" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.26"/><polygon points="90,34 126,55 90,76 54,55" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.25" stroke-opacity="0.38"/><circle cx="90" cy="55" r="5" fill="currentColor" fill-opacity="0.6"/></svg>';
  }
  if (accent === "teal") {
    return '<svg aria-hidden="true" viewBox="0 0 180 120" fill="none" class="bento-motif-svg"><rect x="24" y="20" width="58" height="80" rx="8" stroke="currentColor" stroke-opacity="0.24"/><rect x="98" y="20" width="58" height="80" rx="8" stroke="currentColor" stroke-opacity="0.24"/><path d="M82 28 C88 24, 92 24, 98 28" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.36"/><path d="M82 92 C88 88, 92 88, 98 92" stroke="currentColor" stroke-width="1.5" stroke-opacity="0.36"/><line x1="36" y1="42" x2="70" y2="42" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.35"/><line x1="110" y1="42" x2="144" y2="42" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.35"/><circle cx="142" cy="82" r="4.5" fill="currentColor" fill-opacity="0.52"/></svg>';
  }
  if (accent === "blue") {
    return '<svg aria-hidden="true" viewBox="0 0 180 120" fill="none" class="bento-motif-svg"><rect x="14" y="14" width="152" height="92" rx="12" stroke="currentColor" stroke-opacity="0.2"/><line x1="30" y1="36" x2="104" y2="36" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-opacity="0.45"/><line x1="30" y1="54" x2="146" y2="54" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.22"/><line x1="30" y1="68" x2="132" y2="68" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.22"/><line x1="30" y1="82" x2="88" y2="82" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-opacity="0.16"/><circle cx="140" cy="36" r="5" fill="currentColor" fill-opacity="0.55"/></svg>';
  }
  return '<svg aria-hidden="true" viewBox="0 0 180 120" fill="none" class="bento-motif-svg"><circle cx="90" cy="60" r="40" stroke="currentColor" stroke-opacity="0.22" stroke-dasharray="3 5"/><ellipse cx="90" cy="60" rx="64" ry="22" transform="rotate(-18 90 60)" stroke="currentColor" stroke-opacity="0.32"/><circle cx="90" cy="60" r="7" fill="currentColor" fill-opacity="0.52"/></svg>';
}

function renderAppCard(app: PublicApp, index: number, span: number, lang: ResolvedLang): string {
  const display = resolveAppDisplay(app, index, lang);
  const host = extractHost(app.public_url);
  const hasImg = Boolean(app.icon_url);
  const iconInner = hasImg
    ? `<img src="${escapeHtml(app.icon_url || "")}" alt="" width="24" height="24" loading="lazy" decoding="async" />${renderFallbackIcon()}`
    : renderFallbackIcon();

  return `<a href="${escapeHtml(app.public_url)}" target="_blank" rel="noopener noreferrer" class="bento-card-link" data-span="${span}" data-accent="${display.accent}" data-app-index="${index}">
    <article class="bento-card">
      <div class="bento-card-main">
        <header class="bento-card-header">
          <span class="bento-app-icon${hasImg ? "" : " use-fallback"}" aria-hidden="true">${iconInner}</span>
          <span class="bento-tag" data-app-field="tag">${escapeHtml(display.tag)}</span>
          <span class="bento-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg></span>
        </header>
        <div class="bento-card-copy">
          <h3 class="bento-card-title" data-app-field="title">${escapeHtml(display.title)}</h3>
          <p class="bento-card-desc"${display.desc ? "" : " hidden"} data-app-field="desc">${escapeHtml(display.desc)}</p>
        </div>
        <footer class="bento-card-footer">
          <span class="bento-host font-mono">${escapeHtml(host)}</span>
          <span class="bento-cta" data-i18n="card.visit">${escapeHtml(translate(lang, "card.visit"))}</span>
        </footer>
      </div>
      <div class="bento-card-motif" aria-hidden="true">${renderCardMotif(display.accent)}</div>
    </article>
  </a>`;
}

function renderFooterContactPills(portal: PortalPayload, lang: ResolvedLang): string {
  const pills: string[] = [];
  if (portal.site.githubUrl) {
    const sub = portal.site.githubLabel
      ? `<span class="footer-pill-sub font-mono">${escapeHtml(portal.site.githubLabel)}</span>`
      : "";
    pills.push(`<a href="${escapeHtml(portal.site.githubUrl)}" target="_blank" rel="noopener noreferrer" class="footer-contact-pill">
      <svg class="footer-pill-icon" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
      <span class="footer-pill-label" data-i18n="footer.github">${escapeHtml(translate(lang, "footer.github"))}</span>
      ${sub}
      <svg class="footer-pill-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>
    </a>`);
  }
  if (portal.site.email) {
    pills.push(`<a href="mailto:${escapeHtml(portal.site.email)}" class="footer-contact-pill">
      <svg class="footer-pill-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
      <span class="footer-pill-label" data-i18n="footer.email">${escapeHtml(translate(lang, "footer.email"))}</span>
      <span class="footer-pill-sub font-mono">${escapeHtml(portal.site.email)}</span>
    </a>`);
  }
  if (pills.length === 0) return "";
  return `<nav class="footer-contact-pills" aria-label="${escapeHtml(translate(lang, "footer.contactAria"))}" data-i18n-aria="footer.contactAria">
    ${pills.join("\n")}
  </nav>`;
}

export function renderPortalHTML(
  portal: PortalPayload,
  assets: { cssPath: string; jsPath: string },
  lang: ResolvedLang = "zh"
): string {
  const brand = portal.branding.name || "Waypost";
  const defaultBg: BackgroundPreset = portal.branding.default_background || "orbital";
  const customImageUrl = portal.branding.background_image_url || "";
  const availableBgs: BackgroundPreset[] = customImageUrl
    ? [...BUILT_IN_BACKGROUNDS, "custom"]
    : [...BUILT_IN_BACKGROUNDS];
  const appSpans = computeBentoSpans(portal.apps.length);
  const t = (key: TranslationKey) => translate(lang, key, { brand });
  const copy = resolveSiteCopy(portal.site, lang, brand);

  const bgLabelKeys: Record<BackgroundPreset, TranslationKey> = {
    minimal: "pref.bg.minimal",
    orbital: "pref.bg.orbital",
    aurora: "pref.bg.aurora",
    dotgrid: "pref.bg.dotgrid",
    mesh: "pref.bg.mesh",
    custom: "pref.bg.custom"
  };

  const bgMenuButtons = availableBgs
    .map((bg) => {
      const styleAttr =
        bg === "custom" && customImageUrl
          ? ` style="background-image:url('${escapeHtml(customImageUrl)}')"`
          : "";
      const defaultHint =
        bg === defaultBg
          ? `<span class="menu-hint" data-i18n="pref.bg.defaultBadge">${escapeHtml(t("pref.bg.defaultBadge"))}</span>`
          : "";
      return `<button type="button" role="menuitemradio" aria-checked="${bg === defaultBg}" data-bg-opt="${bg}">
        <span class="bg-swatch-preview" data-bg="${bg}" aria-hidden="true"${styleAttr}></span>
        <span data-i18n="${bgLabelKeys[bg]}">${escapeHtml(t(bgLabelKeys[bg]))}</span>
        ${defaultHint}
      </button>`;
    })
    .join("");

  const appCardsHTML =
    portal.apps.length > 0
      ? portal.apps.map((app, i) => renderAppCard(app, i, appSpans[i] ?? 2, lang)).join("\n")
      : `<article class="bento-card bento-empty-card" data-span="6">
          <h3 class="bento-card-title" data-i18n="empty.title">${escapeHtml(t("empty.title"))}</h3>
          <p class="bento-card-desc" data-i18n="empty.desc">${escapeHtml(t("empty.desc"))}</p>
        </article>`;

  const heroTagsHTML = copy.heroTags
    .map((tag, idx) => `<li class="hero-tag-pill" data-hero-tag-idx="${idx}">${escapeHtml(tag)}</li>`)
    .join("\n          ");

  const safePortalJSON = escapeInlineJSON(portal);
  const titleText = t("site.title");
  const canonicalMeta = portal.site.canonicalUrl
    ? `<link rel="canonical" href="${escapeHtml(portal.site.canonicalUrl)}" />
  <meta property="og:url" content="${escapeHtml(portal.site.canonicalUrl)}" />`
    : "";
  const brandHostBadge = portal.site.canonicalHost
    ? `<span class="brand-host font-mono">${escapeHtml(portal.site.canonicalHost)}</span>`
    : "";

  return `<!doctype html>
<html lang="${lang === "en" ? "en" : "zh-CN"}" data-citadel-bg="${escapeHtml(defaultBg)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#f4f6f9" />
  <title>${escapeHtml(titleText)}</title>
  <meta name="description" content="${escapeHtml(copy.heroSubtitle)}" />
  ${canonicalMeta}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(titleText)}" />
  <meta property="og:description" content="${escapeHtml(copy.heroSubtitle)}" />
  <link rel="stylesheet" href="${escapeHtml(assets.cssPath)}" />
  <script id="waypost-portal" type="application/json">${safePortalJSON}</script>
  <script>
    (() => {
      try {
        const s = localStorage.getItem("color-scheme");
        const m = document.querySelector('meta[name="color-scheme"]');
        const sc = s === "light" || s === "dark" ? s : "light dark";
        if (m) m.setAttribute("content", sc);
        const dk = sc === "dark" || (sc === "light dark" && matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
        const tc = document.querySelector('meta[name="theme-color"]');
        if (tc) tc.setAttribute("content", dk ? "#0b0f17" : "#f4f6f9");
        const l = localStorage.getItem("citadel-lang");
        const rl = l === "zh" || l === "en" ? l : ((navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "zh-CN"]).some((x) => String(x).toLowerCase().startsWith("zh")) ? "zh" : "en");
        document.documentElement.lang = rl === "en" ? "en" : "zh-CN";
        const b = localStorage.getItem("citadel-bg");
        if (b === "minimal" || b === "orbital" || b === "aurora" || b === "dotgrid" || b === "mesh" || b === "custom") {
          document.documentElement.dataset.citadelBg = b;
        }
      } catch {}
    })();
  </script>
</head>
<body>
  <div class="waypost-shell${defaultBg !== "minimal" ? " has-backdrop" : ""}">
    <div aria-hidden="true" class="waypost-backdrop" data-bg="${escapeHtml(defaultBg)}">
      <svg class="waypost-backdrop-orbital-svg" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(720 380)">
          <circle r="210" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" />
          <circle r="345" stroke="currentColor" stroke-width="1" stroke-dasharray="4 8" stroke-opacity="0.14" />
          <circle r="500" stroke="currentColor" stroke-width="1" stroke-opacity="0.1" />
          <circle r="670" stroke="currentColor" stroke-width="1" stroke-opacity="0.06" />
          <g transform="rotate(-22)">
            <ellipse rx="560" ry="195" stroke="currentColor" stroke-width="1.25" stroke-opacity="0.18" />
            <ellipse rx="390" ry="138" stroke="currentColor" stroke-width="1" stroke-opacity="0.13" />
            <circle cx="560" cy="0" r="4.5" fill="var(--accent)" fill-opacity="0.48" />
            <circle cx="-390" cy="0" r="3" fill="var(--accent)" fill-opacity="0.36" />
          </g>
          <g transform="rotate(30)">
            <ellipse rx="610" ry="172" stroke="currentColor" stroke-width="1" stroke-opacity="0.1" />
            <circle cx="0" cy="-172" r="3.5" fill="var(--accent)" fill-opacity="0.34" />
          </g>
        </g>
      </svg>
      ${customImageUrl ? `<div class="waypost-backdrop-image" style="background-image:url('${escapeHtml(customImageUrl)}')"></div><div class="waypost-backdrop-scrim"></div>` : ""}
    </div>

    <header class="waypost-header">
      <a href="/" class="waypost-brand-link">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 64 64" fill="none">
            <path d="M46.86 18.62 A20 20 0 1 0 46.86 45.38" stroke="currentColor" stroke-width="6.4" stroke-linecap="round" />
            <circle cx="32" cy="32" r="7.2" fill="currentColor" />
            <circle cx="51" cy="32" r="3.9" fill="currentColor" />
          </svg>
        </span>
        <span class="brand-name">${escapeHtml(brand)}</span>
        ${brandHostBadge}
      </a>

      <div class="prefs-bar">
        <div class="prefs-menu-wrap">
          <button id="appearance-trigger" type="button" class="waypost-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHtml(t("pref.appearance"))}: ${escapeHtml(t("pref.theme.system"))}" commandfor="appearance-popover" command="toggle-popover">
            <span class="trigger-inner">
              <span id="theme-trigger-icon" class="trigger-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
              </span>
              <span id="theme-trigger-label">${escapeHtml(t("pref.theme.system"))}</span>
            </span>
            <span class="trigger-chevron" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </span>
          </button>
          <div id="appearance-popover" popover="auto" class="waypost-menu-popover">
            <div focusgroup="menu nomemory" aria-labelledby="appearance-trigger">
              <div class="menu-section-label" aria-hidden="true" data-i18n="pref.themeSection">${escapeHtml(t("pref.themeSection"))}</div>
              <div role="group" aria-label="${escapeHtml(t("pref.appearanceGroup"))}" data-i18n-aria="pref.appearanceGroup">
                <button type="button" role="menuitemradio" aria-checked="true" data-theme-opt="system">
                  <span class="menu-item-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg></span>
                  <span data-i18n="pref.theme.system">${escapeHtml(t("pref.theme.system"))}</span>
                  <span id="theme-system-hint" class="menu-hint"></span>
                </button>
                <button type="button" role="menuitemradio" aria-checked="false" data-theme-opt="light">
                  <span class="menu-item-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg></span>
                  <span data-i18n="pref.theme.lightFull">${escapeHtml(t("pref.theme.lightFull"))}</span>
                </button>
                <button type="button" role="menuitemradio" aria-checked="false" data-theme-opt="dark">
                  <span class="menu-item-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg></span>
                  <span data-i18n="pref.theme.darkFull">${escapeHtml(t("pref.theme.darkFull"))}</span>
                </button>
              </div>
              <hr class="menu-separator" />
              <div class="menu-section-label" aria-hidden="true" data-i18n="pref.backgroundSection">${escapeHtml(t("pref.backgroundSection"))}</div>
              <div role="group" aria-label="${escapeHtml(t("pref.backgroundGroup"))}" data-i18n-aria="pref.backgroundGroup">
                ${bgMenuButtons}
              </div>
            </div>
          </div>
        </div>

        <div class="prefs-menu-wrap">
          <button id="lang-trigger" type="button" class="waypost-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="${escapeHtml(t("pref.language"))}: ${escapeHtml(t(lang === "en" ? "pref.lang.shortEn" : "pref.lang.shortZh"))}" commandfor="lang-popover" command="toggle-popover">
            <span class="trigger-inner">
              <span class="trigger-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
              </span>
              <span id="lang-trigger-label">${escapeHtml(t(lang === "en" ? "pref.lang.shortEn" : "pref.lang.shortZh"))}</span>
            </span>
            <span class="trigger-chevron" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </span>
          </button>
          <div id="lang-popover" popover="auto" class="waypost-menu-popover">
            <div focusgroup="menu nomemory" aria-labelledby="lang-trigger">
              <div role="group" aria-label="${escapeHtml(t("pref.languageGroup"))}" data-i18n-aria="pref.languageGroup">
                <button type="button" role="menuitemradio" aria-checked="true" data-lang-opt="system">
                  <span data-i18n="pref.lang.system">${escapeHtml(t("pref.lang.system"))}</span>
                  <span id="lang-system-hint" class="menu-hint"></span>
                </button>
                <button type="button" role="menuitemradio" aria-checked="false" data-lang-opt="zh">
                  <span>简体中文</span>
                </button>
                <button type="button" role="menuitemradio" aria-checked="false" data-lang-opt="en">
                  <span>English</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>

    <main class="waypost-main">
      <section class="hero-section">
        <div class="hero-eyebrow">
          <span class="hero-pulse-dot" aria-hidden="true"></span>
          <span data-i18n="hero.eyebrow">${escapeHtml(t("hero.eyebrow"))}</span>
        </div>
        <h1 class="hero-headline" data-site-copy="heroHeadline">${escapeHtml(copy.heroHeadline)}</h1>
        <p class="hero-subtitle" data-site-copy="heroSubtitle">${escapeHtml(copy.heroSubtitle)}</p>
        <ul class="hero-tags" aria-label="${escapeHtml(brand)}">
          ${heroTagsHTML}
        </ul>
      </section>

      <section aria-labelledby="ecosystem-heading" class="ecosystem-section">
        <div class="section-bar">
          <h2 id="ecosystem-heading" class="section-heading" data-i18n="section.ecosystem">${escapeHtml(t("section.ecosystem"))}</h2>
          ${portal.source === "citadel" ? `<span class="sync-pill"><span class="sync-dot" aria-hidden="true"></span><span data-i18n="card.liveSync">${escapeHtml(t("card.liveSync"))}</span></span>` : ""}
        </div>

        <div class="bento-grid">
          ${appCardsHTML}
        </div>
      </section>
    </main>

    <footer class="waypost-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <span class="footer-brand-name">${escapeHtml(brand)}</span>
          <span aria-hidden="true">·</span>
          <span data-site-copy="footerTagline">${escapeHtml(copy.footerTagline)}</span>
        </div>
        ${renderFooterContactPills(portal, lang)}
      </div>
    </footer>
  </div>
  <script type="module" src="${escapeHtml(assets.jsPath)}"></script>
</body>
</html>`;
}
