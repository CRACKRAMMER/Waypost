# Waypost

A lightweight, zero-framework personal digital portal built for **Cloudflare Workers**. Waypost server-renders your public ecosystem homepage at the edge by syncing public branding and application metadata from a [Citadel](https://github.com/CRACKRAMMER/Citadel) identity gateway — with edge caching (`caches.default`), offline fallback, dark/light theme & background presets, and automatic Chinese/English localization.

## Features

- **Edge SSR + Zero Runtime Framework**: Compiles to a single tiny Worker bundle (~40 KB) with instant first paint, clean semantic HTML, and progressive TypeScript enhancement.
- **Citadel Single Source of Truth**: Hydrates from `GET /api/v1/public/branding` and `GET /api/v1/public/apps` (respecting `public_visible`, `public_sort_order`, and bilingual `public_meta` configured in Citadel's `/apps` admin console). Never exposes admin console routes or internal topology.
- **Responsive Pure-App Bento Grid**: Automatically adapts to 1, 2, 3 (3 equal columns on desktop), 4 (2×2), and 5+ applications in strict DOM tab order without dense reordering.
- **Unified Appearance & Language Controls**: Native Popover API (`popover="auto"`, `commandfor`, `focusgroup="menu"`) supporting System/Light/Dark themes, 5 zero-external-asset background presets (`minimal`, `orbital`, `aurora`, `dotgrid`, `mesh`, plus optional site `custom` wallpaper), and live ZH/EN switching synced via `localStorage`.
- **Clean Footer Contact Pills**: Optional GitHub and email pill links rendered cleanly in the footer — strictly separated from application cards and omitted automatically when unconfigured.

## Environment Variables

Configure these in your local `wrangler.jsonc` (copied from [`wrangler.jsonc.example`](./wrangler.jsonc.example), ignored by Git) or Cloudflare Workers Dashboard:

| Variable | Required | Description |
| --- | --- | --- |
| `CITADEL_ORIGIN` | Recommended | Base URL of your Citadel server (e.g. `https://admin.example.com`). |
| `SITE_URL` | Optional | Canonical public URL of this portal (e.g. `https://example.com`). |
| `SITE_NAME` | Optional | Fallback brand name if Citadel is temporarily unreachable (default: `Waypost`). |
| `CONTACT_GITHUB_URL` | Optional | GitHub profile URL rendered as a footer contact pill. |
| `CONTACT_EMAIL` | Optional | Contact email rendered as a `mailto:` footer contact pill. |
| `HERO_HEADLINE_ZH` / `HERO_HEADLINE_EN` | Optional | Override default bilingual Hero headline. |
| `HERO_SUBTITLE_ZH` / `HERO_SUBTITLE_EN` | Optional | Override default bilingual Hero subtitle & `<meta name="description">`. |
| `HERO_TAGS_ZH` / `HERO_TAGS_EN` | Optional | Comma-separated Hero identity pills (up to 6 items). |
| `FOOTER_TAGLINE_ZH` / `FOOTER_TAGLINE_EN` | Optional | Override default bilingual footer tagline. |

## Local Development

```bash
npm install
npm run build
npm test
```

## Deploying to Cloudflare Workers

1. Copy the example config and fill in your domain and `CITADEL_ORIGIN`:
   ```bash
   cp wrangler.jsonc.example wrangler.jsonc
   ```
2. Build the embedded asset module and bundle:
   ```bash
   npm run build
   ```
3. Deploy with Wrangler or `cf`:
   ```bash
   npx wrangler deploy
   ```
4. *(Optional)* In Cloudflare Zone **Redirect Rules**, add a `301` redirect from `www.example.com` to `https://example.com` (preserving path and query string) if you want apex-canonical URLs.
5. In Citadel's environment config, add your portal origin to `CITADEL_CORS_EXTRA_ORIGINS` if needed, and edit each app's **Public Portal Display** settings directly in Citadel's `/apps` admin view.

## License

[MIT](./LICENSE)
