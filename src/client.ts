import {
  FALLBACK_BRANDING,
  resolveAppDisplay,
  resolveSiteCopy,
  sanitizeSafeUrl,
  toSafeCssUrl,
  translate,
  type BackgroundPreset,
  type PortalPayload,
  type ResolvedLang,
  type TranslationKey
} from "../shared/portal";

type ThemeChoice = "system" | "light" | "dark";
type LangChoice = "system" | "zh" | "en";

const THEME_KEY = "color-scheme";
const BG_KEY = "citadel-bg";
const LANG_KEY = "citadel-lang";

const VALID_BG = new Set<BackgroundPreset>([
  "minimal",
  "orbital",
  "aurora",
  "dotgrid",
  "mesh",
  "custom"
]);

const THEME_ICONS: Record<ThemeChoice, string> = {
  system:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>',
  light:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  dark:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>'
};

function readPortal(): PortalPayload | null {
  const el = document.getElementById("waypost-portal");
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as PortalPayload;
  } catch {
    return null;
  }
}

function readSystemTheme(): "light" | "dark" {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readStoredTheme(): ThemeChoice {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // ignore
  }
  return "system";
}

function detectSystemLang(): ResolvedLang {
  const langs =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || "zh-CN"];
  return langs.some((l) => String(l).toLowerCase().startsWith("zh")) ? "zh" : "en";
}

function readStoredLang(): LangChoice {
  try {
    const val = localStorage.getItem(LANG_KEY);
    if (val === "zh" || val === "en") return val;
  } catch {
    // ignore
  }
  return "system";
}

function readStoredBg(): BackgroundPreset | null {
  try {
    const raw = localStorage.getItem(BG_KEY)?.trim().toLowerCase() as BackgroundPreset | undefined;
    if (raw && VALID_BG.has(raw)) return raw;
  } catch {
    // ignore
  }
  return null;
}

function supportsCommandInvokers(): boolean {
  return "commandForElement" in HTMLButtonElement.prototype;
}

function supportsFocusGroup(): boolean {
  return "focusGroup" in HTMLElement.prototype;
}

function supportsAnchorArea(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

function init(): void {
  const portal = readPortal();
  const brandName = portal?.branding?.name || FALLBACK_BRANDING.name;
  const customImageUrl = sanitizeSafeUrl(portal?.branding?.background_image_url);
  const customCssUrl = toSafeCssUrl(customImageUrl);
  const siteDefaultBg: BackgroundPreset =
    portal?.branding?.default_background === "custom" && !customImageUrl
      ? "orbital"
      : portal?.branding?.default_background || "orbital";

  if (customCssUrl) {
    document
      .querySelectorAll<HTMLElement>('.waypost-backdrop-image, .bg-swatch-preview[data-bg="custom"]')
      .forEach((el) => {
        el.style.backgroundImage = customCssUrl;
      });
  }

  let themeChoice: ThemeChoice = readStoredTheme();
  let langChoice: LangChoice = readStoredLang();
  let bgOverride: BackgroundPreset | null = readStoredBg();

  const shell = document.querySelector<HTMLElement>(".waypost-shell");
  const backdrop = document.querySelector<HTMLElement>(".waypost-backdrop");

  const resolvedTheme = () => (themeChoice === "system" ? readSystemTheme() : themeChoice);
  const resolvedLang = (): ResolvedLang => (langChoice === "system" ? detectSystemLang() : langChoice);
  const resolvedBg = (): BackgroundPreset => {
    if (bgOverride && (bgOverride !== "custom" || customImageUrl)) return bgOverride;
    return siteDefaultBg;
  };

  function syncThemeUI(): void {
    const rt = resolvedTheme();
    const cs = document.querySelector('meta[name="color-scheme"]');
    if (cs) cs.setAttribute("content", themeChoice === "system" ? "light dark" : themeChoice);
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute("content", rt === "dark" ? "#0b0f17" : "#f4f6f9");

    const lang = resolvedLang();
    const triggerLabel = document.getElementById("theme-trigger-label");
    const triggerIcon = document.getElementById("theme-trigger-icon");
    const triggerBtn = document.getElementById("appearance-trigger");

    const labelKey: TranslationKey =
      themeChoice === "light"
        ? "pref.theme.light"
        : themeChoice === "dark"
          ? "pref.theme.dark"
          : "pref.theme.system";
    const labelText = translate(lang, labelKey);
    if (triggerLabel) triggerLabel.textContent = labelText;
    if (triggerIcon) triggerIcon.innerHTML = THEME_ICONS[themeChoice] ?? THEME_ICONS.system;
    if (triggerBtn) {
      triggerBtn.setAttribute("aria-label", `${translate(lang, "pref.appearance")}: ${labelText}`);
    }

    const sysHint = document.getElementById("theme-system-hint");
    if (sysHint) {
      sysHint.textContent = translate(
        lang,
        readSystemTheme() === "dark" ? "pref.theme.currentDark" : "pref.theme.currentLight"
      );
    }

    document.querySelectorAll<HTMLButtonElement>("[data-theme-opt]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.themeOpt === themeChoice));
    });
  }

  function syncBgUI(): void {
    const bg = resolvedBg();
    document.documentElement.dataset.citadelBg = bg;
    if (backdrop) backdrop.dataset.bg = bg;
    if (shell) shell.classList.toggle("has-backdrop", bg !== "minimal");

    document.querySelectorAll<HTMLButtonElement>("[data-bg-opt]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.bgOpt === bg));
    });
  }

  function syncLangUI(): void {
    const lang = resolvedLang();
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.title = translate(lang, "site.title", { brand: brandName });

    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n as TranslationKey | undefined;
      if (!key) return;
      el.textContent = translate(lang, key, { brand: brandName });
    });

    document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => {
      const key = el.dataset.i18nAria as TranslationKey | undefined;
      if (!key) return;
      el.setAttribute("aria-label", translate(lang, key, { brand: brandName }));
    });

    const copy = resolveSiteCopy(portal?.site, lang, brandName);
    document.querySelectorAll<HTMLElement>("[data-site-copy]").forEach((el) => {
      const key = el.dataset.siteCopy as keyof typeof copy | undefined;
      if (key === "heroHeadline" || key === "heroSubtitle" || key === "footerTagline") {
        el.textContent = copy[key];
      }
    });
    document.querySelectorAll<HTMLElement>("[data-hero-tag-idx]").forEach((el) => {
      const idx = Number.parseInt(el.dataset.heroTagIdx || "", 10);
      if (Number.isInteger(idx) && copy.heroTags[idx]) {
        el.textContent = copy.heroTags[idx];
      }
    });

    if (portal?.apps) {
      document.querySelectorAll<HTMLElement>("[data-app-index]").forEach((cardEl) => {
        const idx = Number.parseInt(cardEl.dataset.appIndex || "", 10);
        const app = Number.isInteger(idx) ? portal.apps[idx] : undefined;
        if (!app) return;
        const display = resolveAppDisplay(app, idx, lang);
        const titleEl = cardEl.querySelector<HTMLElement>('[data-app-field="title"]');
        const tagEl = cardEl.querySelector<HTMLElement>('[data-app-field="tag"]');
        const descEl = cardEl.querySelector<HTMLElement>('[data-app-field="desc"]');
        if (titleEl) titleEl.textContent = display.title;
        if (tagEl) tagEl.textContent = display.tag;
        if (descEl) {
          descEl.textContent = display.desc;
          descEl.hidden = !display.desc;
        }
      });
    }

    const shortLabel = translate(lang, lang === "zh" ? "pref.lang.shortZh" : "pref.lang.shortEn");
    const langTriggerLabel = document.getElementById("lang-trigger-label");
    const langTriggerBtn = document.getElementById("lang-trigger");
    if (langTriggerLabel) langTriggerLabel.textContent = shortLabel;
    if (langTriggerBtn) {
      langTriggerBtn.setAttribute("aria-label", `${translate(lang, "pref.language")}: ${shortLabel}`);
    }

    const sysLangHint = document.getElementById("lang-system-hint");
    if (sysLangHint) {
      const sl = detectSystemLang();
      sysLangHint.textContent = translate(lang, sl === "zh" ? "pref.lang.shortZh" : "pref.lang.shortEn");
    }

    document.querySelectorAll<HTMLButtonElement>("[data-lang-opt]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.langOpt === langChoice));
    });

    syncThemeUI();
  }

  // Wire accessible Popover menus (native commandfor + focusgroup, with fallbacks)
  document.querySelectorAll<HTMLButtonElement>("button.waypost-menu-trigger").forEach((trigger) => {
    const popoverId = trigger.getAttribute("commandfor");
    if (!popoverId) return;
    const popover = document.getElementById(popoverId);
    const menu = popover?.querySelector<HTMLElement>('[focusgroup~="menu"]');
    if (!popover || !menu) return;

    let enterOnOpen = false;
    let pointerDown = false;

    const focusFirst = () => {
      menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
    };

    const positionFallback = () => {
      if (supportsAnchorArea()) return;
      const rect = trigger.getBoundingClientRect();
      const popRect = popover.getBoundingClientRect();
      const gap = 6;
      const pad = 8;
      let top = rect.bottom + gap;
      if (top + popRect.height > window.innerHeight - pad) {
        top = Math.max(pad, rect.top - popRect.height - gap);
      }
      let left = rect.right - popRect.width;
      if (left < pad) left = pad;
      if (left + popRect.width > window.innerWidth - pad) {
        left = Math.max(pad, window.innerWidth - popRect.width - pad);
      }
      popover.style.top = `${Math.round(top)}px`;
      popover.style.left = `${Math.round(left)}px`;
    };

    const closeAndRestore = (fromPointer: boolean) => {
      try {
        (
          trigger as HTMLButtonElement & {
            focus: (o?: FocusOptions & { focusVisible?: boolean }) => void;
          }
        ).focus({ preventScroll: true, focusVisible: !fromPointer });
      } catch {
        trigger.focus({ preventScroll: true });
      }
      if (popover.matches(":popover-open")) {
        popover.hidePopover();
      }
    };

    if (!supportsFocusGroup()) {
      menu.setAttribute("role", "menu");
      menu.addEventListener(
        "keydown",
        (event) => {
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
          const items = Array.from(menu.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
          if (items.length === 0) return;
          const current = items.indexOf(document.activeElement as HTMLButtonElement);
          const next =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? items.length - 1
                : current < 0
                  ? 0
                  : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
          event.preventDefault();
          event.stopImmediatePropagation();
          items[next].focus({ preventScroll: true });
        },
        true
      );
    }

    popover.addEventListener("toggle", (event) => {
      const isOpen = (event as ToggleEvent).newState === "open";
      trigger.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        positionFallback();
        if (enterOnOpen) {
          enterOnOpen = false;
          focusFirst();
        } else if (pointerDown) {
          pointerDown = false;
          try {
            (
              trigger as HTMLButtonElement & {
                focus: (o?: FocusOptions & { focusVisible?: boolean }) => void;
              }
            ).focus({ preventScroll: true, focusVisible: false });
          } catch {
            // ignore
          }
        }
      } else {
        enterOnOpen = false;
        pointerDown = false;
      }
    });

    document.addEventListener("focusin", (event) => {
      if (!popover.matches(":popover-open")) return;
      const target = event.target as Node | null;
      if (target && !popover.contains(target) && target !== trigger) {
        popover.hidePopover();
      }
    });

    window.addEventListener("resize", positionFallback);

    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      pointerDown = true;
    });

    trigger.addEventListener("click", (e) => {
      const fromKeyboard = e.detail === 0;
      if (fromKeyboard) {
        pointerDown = false;
        enterOnOpen = true;
      }
      if (supportsCommandInvokers()) return;
      e.preventDefault();
      if (popover.matches(":popover-open")) {
        closeAndRestore(!fromKeyboard);
      } else {
        try {
          (popover as HTMLElement & { showPopover: (opts?: { source?: HTMLElement }) => void }).showPopover({
            source: trigger
          });
        } catch {
          popover.showPopover();
        }
      }
    });

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (popover.matches(":popover-open")) {
          focusFirst();
        } else {
          enterOnOpen = true;
          trigger.click();
        }
      }
    });

    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeAndRestore(false);
      } else if (e.key === "Tab" && popover.matches(":popover-open")) {
        popover.hidePopover();
      }
    });

    menu.querySelectorAll<HTMLButtonElement>("button").forEach((item) => {
      item.addEventListener("pointermove", (e) => {
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        if (hit && item.contains(hit)) {
          try {
            (
              item as HTMLButtonElement & {
                focus: (o?: FocusOptions & { focusVisible?: boolean }) => void;
              }
            ).focus({ preventScroll: true, focusVisible: false });
          } catch {
            // ignore
          }
        }
      });

      item.addEventListener("click", (e) => {
        const fromPointer = e.detail > 0;
        if (item.dataset.themeOpt) {
          themeChoice = item.dataset.themeOpt as ThemeChoice;
          try {
            if (themeChoice === "system") localStorage.removeItem(THEME_KEY);
            else localStorage.setItem(THEME_KEY, themeChoice);
          } catch {
            // ignore
          }
          syncThemeUI();
        } else if (item.dataset.bgOpt) {
          const next = item.dataset.bgOpt as BackgroundPreset;
          try {
            if (next === siteDefaultBg) {
              localStorage.removeItem(BG_KEY);
              bgOverride = null;
            } else {
              localStorage.setItem(BG_KEY, next);
              bgOverride = next;
            }
          } catch {
            bgOverride = next === siteDefaultBg ? null : next;
          }
          syncBgUI();
        } else if (item.dataset.langOpt) {
          langChoice = item.dataset.langOpt as LangChoice;
          try {
            if (langChoice === "system") localStorage.removeItem(LANG_KEY);
            else localStorage.setItem(LANG_KEY, langChoice);
          } catch {
            // ignore
          }
          syncLangUI();
        }
        closeAndRestore(fromPointer);
      });
    });
  });

  // App icon image error fallbacks
  document.querySelectorAll<HTMLImageElement>(".bento-app-icon img").forEach((img) => {
    const onFail = () => img.parentElement?.classList.add("use-fallback");
    if (img.complete && img.naturalWidth === 0) onFail();
    else img.addEventListener("error", onFail, { once: true });
  });

  // Live system & cross-tab sync
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncThemeUI);
  }
  window.addEventListener("languagechange", syncLangUI);
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY || event.key === null) {
      themeChoice = readStoredTheme();
      syncThemeUI();
    }
    if (event.key === BG_KEY || event.key === null) {
      bgOverride = readStoredBg();
      syncBgUI();
    }
    if (event.key === LANG_KEY || event.key === null) {
      langChoice = readStoredLang();
      syncLangUI();
    }
  });

  syncBgUI();
  syncLangUI();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
