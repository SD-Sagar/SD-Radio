# SD-Radio

> **Tune Into The World.**

**SD-Radio** is a fast, installable, frontend-first global internet radio receiver built with React, TypeScript, Vite, Redux Toolkit, and Tailwind CSS. Discover, search, listen to, save, and share live radio stations from India and around the world — with **no registration, no subscription, and no database**.

---

## Features

- **India Default Discovery** — Opens straight to Indian stations with **All India** browsing, dynamic **State** filter (34+ states from the live directory), **Category** chips, **Language** filter, **Sort**, and debounced **Search**.
- **World & Countries Explorer** — Browse global stations, popular countries, recently explored countries, languages, and genres across the entire Radio Browser directory.
- **Persistent Global Audio Engine** — Single HTML5 `<audio>` instance that survives route changes and rerenders, with buffering/loading indicators, retry recovery, stream health classification (offline, HTTPS mixed-content, network, unsupported format), and **Media Session API** lock-screen controls.
- **Live Song Titles (Now Playing)** — Stateless `/api/now-playing` endpoint reads ICY `StreamTitle` metadata directly from radio streams (with UTF-8 + **Windows-1251 Cyrillic** decoding for Russian stations). Displays live track names across the Mini Player, Expanded Mobile Player, Desktop Receiver Panel, and OS lock-screen controls — with a 1-click **Copy Song Name** button.
  - Also works automatically during local `npm run dev` via Vite dev middleware.
- **My Radio (Local Library)** — Stored locally on your device using **IndexedDB** (with `localStorage` fallback): Favorites (reorderable), Custom Playlists (create, rename, delete, reorder), Recently Played history, and **JSON Backup Export & Validated Import**.
- **Zero-Backend Sharing** — Share individual stations (`/?station=UUID&meta=...`) or small collections (`/?collection=...`) using the Web Share API or clipboard fallback. Opening a shared link previews the station/collection with Play and Save actions.
- **Optional Manual FM Dial** — Dedicated regional FM tuning dial (India, World, US, UK, Japan) respecting regional band ranges and channel spacing, matching only stations whose metadata explicitly lists a broadcast frequency.
- **Installable PWA** — Custom SD monogram SVG/PNG icon set, maskable icons, web app manifest, and an offline-capable app-shell service worker (live audio streams are never cached).
- **Universal Responsiveness** — Adapts fluidly from compact phones/foldables (280px+) to tablets, small laptops, desktops, and 4K/ultrawide screens with safe-area insets.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7
- **State Management:** Redux Toolkit + React Redux
- **Styling:** Tailwind CSS v4 + custom frosted glass receiver design system
- **Icons:** Lucide React
- **Audio & System:** HTML5 Audio API, Media Session API
- **Storage:** IndexedDB + `localStorage`
- **External Directory:** [Radio Browser API](https://api.radio-browser.info/) (multi-mirror fallback: `de1`, `nl1`, `at1`, `all.api.radio-browser.info`)
- **Now Playing Endpoint:** Vercel Serverless Function (`api/now-playing.ts`) + Vite local middleware

---

## Project Architecture

```text
SD-Radio/
├── api/
│   └── now-playing.ts          # Stateless Vercel function for ICY StreamTitle metadata
├── cloudflare-worker/
│   └── stream-proxy.js         # Optional Cloudflare Worker for HTTP-only audio streams
├── public/
│   ├── favicon.svg             # Custom SD monogram favicon
│   ├── logo.svg                # Master SVG logo
│   ├── logo-transparent.png    # Transparent PNG logo
│   ├── pwa-192x192.png         # PWA icon (192x192)
│   ├── pwa-512x512.png         # PWA icon (512x512)
│   ├── pwa-maskable-512x512.png# Maskable PWA icon with safe-area margin
│   ├── apple-touch-icon.png    # iOS home-screen icon (180x180)
│   ├── manifest.webmanifest    # PWA manifest
│   └── sw.js                   # App-shell service worker (never caches streams)
├── src/
│   ├── app/
│   │   ├── store/store.ts      # Redux store + IndexedDB/localStorage persistence
│   │   ├── providers/          # AppProviders (hydration, audio, media session, polling)
│   │   └── router/             # Lazy-loaded React Router routes
│   ├── models/                 # Station, Playlist, Preferences models
│   ├── redux/slices/           # playerSlice, librarySlice, preferencesSlice, uiSlice
│   ├── services/               # radioBrowser, audio, storage, mediaSession,
│   │                           # sharing, nowPlaying
│   ├── controllers/            # playerController, sharingController
│   ├── components/             # Reusable UI (common, layout, navigation, player,
│   │                           # station, discovery, search, filters, feedback)
│   ├── views/                  # Home, India, World, Countries, MyRadio, Dial, Settings
│   ├── hooks/                  # useStore, useDebounce, useNowPlaying
│   ├── constants/              # Mirrors, categories, FM band specs, storage keys
│   ├── utils/                  # Formatters, flags, URL/base64 helpers
│   └── index.css               # Design tokens, fluid grids, responsive utilities
├── index.html
├── vercel.json                 # SPA rewrites (excluding /api/) + SW/manifest headers
└── vite.config.ts              # Vite config + local /api/now-playing middleware
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server (includes live /api/now-playing middleware)
npm run dev

# 3. Typecheck and build for production
npm run build

# 4. Preview the production build locally
npm run preview
```

Optional — test the exact Vercel serverless runtime locally:

```bash
npx vercel dev
```

---

## Deploying to Vercel (Step-by-Step)

Push your repository to **GitHub**, **GitLab**, or **Bitbucket**, then follow these steps in Vercel:

1. Go to [vercel.com/new](https://vercel.com/new) and sign in.
2. Click **Import** next to your `SD-Radio` repository.
3. On the **Configure Project** screen, fill in **every field** exactly as shown below:

| Vercel Input Field | Value to Enter / Select | Notes |
| --- | --- | --- |
| **Project Name** | `sd-radio` *(or your preferred name)* | Becomes `https://sd-radio.vercel.app` (if available) |
| **Framework Preset** | `Vite` | Auto-detected by Vercel; select `Vite` manually if needed |
| **Root Directory** | `./` *(leave blank / default)* | Use `./` if `package.json` is at the top level of the repo |
| **Build Command** | `npm run build` | Override toggle can stay off (default) or set to `npm run build` |
| **Output Directory** | `dist` | Matches Vite's default production output |
| **Install Command** | `npm install` | Leave default unless you switched package managers |
| **Environment Variables** | `VITE_STREAM_PROXY_URL` *(optional)* | Set to your Cloudflare Worker URL (no trailing slash) to play HTTP-only stations on HTTPS |

4. Click **Deploy**.
5. Vercel will automatically:
   - Build the static frontend into `dist/`.
   - Deploy `api/now-playing.ts` as a **Serverless Function** at `/api/now-playing`.
   - Apply [vercel.json](vercel.json) so `/api/*` requests go to the function while all app routes (`/india`, `/world`, `/my-radio`, `/dial`, etc.) serve `index.html`.

> **Environment Variables:** Copy [.env.example](.env.example) to `.env` for local reference. Only `VITE_STREAM_PROXY_URL` is supported, and it is optional.

---

## Cloudflare Worker Setup (Play HTTP-Only Stations on HTTPS)

When SD-Radio is hosted on HTTPS (`https://*.vercel.app`), browsers block legacy `http://` audio streams as mixed content. SD-Radio handles this in 3 automatic steps:

1. **`https://` stations** play directly from the browser (0 Worker requests).
2. **`http://` stations** automatically try upgrading to `https://` first.
3. If the broadcaster truly only serves `http://` and `VITE_STREAM_PROXY_URL` is set, SD-Radio transparently streams it through your Cloudflare Worker.

### How to deploy the Worker (~2 minutes, free tier: 100,000 requests/day)

1. Sign in to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create**.
2. Choose **Start with Hello World!** *(do **not** import the GitHub repo — the app stays on Vercel)*.
3. Name it `sd-radio-proxy`, leave **Protect with Cloudflare Access** **OFF**, and click **Deploy**.
4. Click **Edit code**, delete the sample code, paste the entire contents of [cloudflare-worker/stream-proxy.js](cloudflare-worker/stream-proxy.js), and click **Deploy**.
5. Verify by opening your Worker URL (e.g. `https://sd-radio-proxy.<your-subdomain>.workers.dev`) — it should show:
   `SD-Radio Stream Proxy is running. Pass ?url=http://...`
6. In **Vercel → Your Project → Settings → Environment Variables**, add:
   - **Key:** `VITE_STREAM_PROXY_URL`
   - **Value:** `https://sd-radio-proxy.<your-subdomain>.workers.dev` *(no trailing slash)*
7. Click **Redeploy** in Vercel.

---

## Installing SD-Radio as an App (PWA)

- **Android (Chrome / Edge / Brave):** Tap **Install App** in the header/menu or choose **Install app** from the browser menu.
- **Desktop (Chrome / Edge / Chromium):** Click the **Install** icon in the address bar or the **Install App** button at the bottom of the sidebar.
- **iOS (Safari):** Tap **Share** → **Add to Home Screen**.

---

## Known Browser & Platform Limitations

- **Mixed-content HTTPS streams:** When deployed on HTTPS (Vercel), browsers block legacy insecure `http://` audio streams. SD-Radio detects these and displays a clear error notice rather than failing silently.
- **Song title availability:** Not every broadcaster embeds ICY metadata (`StreamTitle`). Talk, news, and stations with blank metadata gracefully fall back to showing the station name and live duration.
- **Background playback:** Audio continues across route changes and screen-off wherever your OS and browser allow it, though aggressive mobile battery managers may pause or terminate background tabs.
- **Local dev caching:** The service worker only registers in production builds (`npm run preview` / Vercel) so local development always serves fresh code.
