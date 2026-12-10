# CLAUDE.md: earprint

Guidance for Claude Code working in this repository. The owner writes in Spanish: reply in Spanish unless asked otherwise. Keep code, comments, commits and the README in English.

## What we are building

**earprint** is a web app that creates an animated, shareable recap of a person's listening ("year in music" style), usable at any time (week, month, year so far), not only at year end.

Two levels:

1. **Top (instant):** top artists/tracks/albums by period. Cheap on API calls, works with little history. Instafest-style.
2. **Full recap:** stats from individual plays (hours, streaks, listening patterns).

Both levels have animated 3D scenes and export to image and video.

## Key decisions (already made, do not re-litigate without asking)

- **Data source: Last.fm only for now.** The user enters a Last.fm username (public data, no OAuth in v1). Spotify users connect Spotify inside Last.fm. Qobuz users need a player that scrobbles to Last.fm/ListenBrainz.
- **No file-import flow** (Spotify extended history, Google Takeout). The owner prefers Last.fm.
- **Stack:** Vite + React + TypeScript SPA, deployed on Vercel. No Next.js.
- **3D:** React Three Fiber + drei + postprocessing. **UI animation:** Framer Motion, via the `motion` package (its current name; import from `motion/react`). The 3D scene is lazy-loaded so `three` (~280 kB gzip) only downloads when a recap opens. Scene text stays in the DOM for now (drei `Text` would fetch fonts from a CDN).
- **Styling and UI primitives:** Tailwind CSS v4 (via `@tailwindcss/vite`, design tokens in `@theme` inside `src/index.css`) + Radix UI (unified `radix-ui` package) for accessible, unstyled primitives (dialogs, selects, tabs, etc.), styled with Tailwind. Font: Inter only, self-hosted via `@fontsource-variable/inter`; never load fonts or assets from third-party CDNs. Icons: Phosphor (`@phosphor-icons/react`, decided 2026-12-09), imported by name with the `*Icon` suffix (the unsuffixed names are deprecated), `aria-hidden` next to visible text. Radix has no skeleton primitive: skeletons are `src/ui/components/Skeleton.tsx` (Radix `Slot` + `VisuallyHidden`). No other component/CSS libraries.
- **Visual design: "Midnight glass"** (decided 2026-12-08). Layout from a light "year in music" poster: big left-aligned title, hero cover in the center with concentric arches (the "aura") behind it, Recap layout: section 1 = title + tall #1 artist card (left), segmented period bar above the scene (center), tracks timeline (right); section 2 = full-width artist strip (#2 onwards). All navigation (period bar, "Probar otro usuario") sits near the header; everything below is information. Heights follow the viewport so a laptop screen shows it all without scrolling. Finish from a dark glass dashboard: near-black `ink`/`night` background, frosted `glass` cards with an inner teal/amber glow, hairline `edge` borders, accents `teal` and `amber` (plus `rose`/`lilac` only in the aura). Tokens live in `src/index.css`; `src/scenes/palette.ts` mirrors them for WebGL. The aura is drawn inside the 3D scene so it ends up in exports. Reference images live in `references/` (git-ignored: third-party designs, inspiration only; never copy their branding).
- **Server:** only small Vercel serverless functions in `api/` (Last.fm proxy with edge caching; later, Apple Music developer-token signing).
- **Data fetching:** TanStack Query. Components never call `fetch`; they use the hooks in `src/api/` (e.g. `useTopArtists`, `useRecentPlays`). The only HTTP call lives in `src/api/lastfm/client.ts`, which talks to our proxy (`/api/lastfm`), never to Last.fm directly. Retries/backoff are configured in `src/api/queryClient.ts`.
- **Routing:** React Router v8 in data mode (`createBrowserRouter` in `src/router.tsx`, `RouterProvider` from `react-router/dom`). Routes: `/`, `/u/:user` (redirects to the default period), `/u/:user/:period` with readable Spanish slugs (`7-dias`, `siempre`...; older English slugs redirect), `*` 404. Loaders in `src/ui/routeLoaders.ts` only validate/normalize the URL and never fetch (data stays in TanStack Query). Navigation uses real links (`<Button asChild><Link/></Button>`). Page titles via React 19 `<title>`. `vercel.json` rewrites non-API paths to `index.html`.
- **Tests:** Vitest for the stats engine.
- **Export:** image first, then video (MediaRecorder first, WebCodecs only if MP4 is needed). The image is composed on a 2D canvas (`src/export/poster.ts`), never by screenshotting the DOM: the 3D scene is rendered off screen with R3F `createRoot` at a fixed `t` with preloaded textures (`renderScene.tsx`), text and lists are drawn with the Midnight glass tokens, and the photo credits are always printed in full (`fitParagraph` shrinks, never cuts). Two posters share the frame: Top (artist/track lists) and full recap (listening time, hourly chart, stat tiles); layouts (story 1080x1920, post 1080x1350) are pure and tested in `posterLayout.ts`. The export chunk loads only when "Compartir" opens. **Video** (`video.ts`): same drawing code, sections revealed on the pure timeline in `videoTimeline.ts` (8 s at 30 fps; the PNG is the `t = Infinity` frame). MediaRecorder over `canvas.captureStream(0)` with one `requestFrame()` per step of `t`, paced in real time, MP4 (H.264) when the browser can record it, else WebM. Static sections are pre-rendered once into layers and only composited per frame around the live scene: redrawing the whole poster per frame stuttered (measured 2026-12-09: 238/240 frames, p95 34.7 ms in dev). No audio (music rights). Move to WebCodecs only if real-time pacing proves unreliable.

## Architecture rules

- Normalize everything into a common event model: `{ track, artist, album, playedAt, durationMs?, source }`. Source adapters (`lastfm`, later `appleMusic`, etc.) convert into it. The stats engine and UI never touch raw API shapes.
- Stats engine = pure functions, no I/O, fully unit tested with fixtures (saved sample responses), never hitting the live API in tests.
- **Scenes are driven by a time value `t`**, not fire-and-forget animations, so the same scene works live in the app and when recorded frame by frame for video export.
- Last.fm: use `user.getTopArtists/Tracks/Albums` (periods: 7day, 1month, 3month, 6month, 12month, overall) for Level 1. Use `user.getRecentTracks` with `from`/`to` (UNIX UTC, max 200 per page, paginated) for Level 2 and exact calendar ranges.
- Throttle requests, handle Last.fm error 29 (rate limit) with backoff, show progress for large histories, and handle: user not found, private listening history, no data yet.
- Cache top-list responses at the edge to avoid hammering Last.fm. Use an identifiable User-Agent.
- The User-Agent (with the owner's contact) comes from the `LASTFM_USER_AGENT` env var, set in `.env.local` and Vercel. Never hardcode the contact in code, tests or commits.
- A brand-new Last.fm account returns `playcount: 0` and empty lists (`total: 0`), not an error. The UI must detect "no data yet" from empty results.

## Images (decided 2026-12-08)

- **Albums and tracks:** Last.fm cover (`extralarge`). Verified: ~96–98% coverage on top-50 albums, `Access-Control-Allow-Origin: *`. Tracks use their album cover. Last.fm's grey star (`2a96cbd8b46e442fc41c2b86b821562f`) counts as missing.
- **Artists:** Last.fm gives no artist photos (but does give the artist MBID). `api/artist-images.ts` resolves a whole top list in two upstream calls: one Wikidata SPARQL query (MBID P434 -> image P18), then the Commons API (`imageinfo` with `iiurlwidth=500` + `extmetadata`, up to 50 files per request) for the thumbnail, author and license. Cached at the edge for a week. Commons now serves thumbnails from `thumb.wikimedia.org` (CORS `*`); use that `thumburl` directly (`Special:FilePath` adds two redirects without CORS headers) and strip its `utm_*` params. Measured 46/49 photos on a heavy top-50 list (2026-12-09). Client: `useArtistPhotos` in `src/api/artistImages/`.
- **Fallbacks:** artist -> cover of their top album -> generated visual (Midnight glass palette). Never leave an empty slot.
- **Credits are required:** Commons images are CC-licensed. Fetch author and license via the Commons API (`extmetadata`, up to 50 files per request) and show them in an in-app "Credits" section **and** as a small credits line on exported images/videos.
- **Rejected:** Deezer API (terms require app approval and forbid combining content with visuals, modifying it and local copies, which conflicts with export). Cover Art Archive (correct CORS but slow and adds ~0 coverage over Last.fm). Do not call MusicBrainz per artist (1 req/s per IP shared by all users).
- CSP `img-src` must allow both Last.fm image hosts (`lastfm.freetls.fastly.net` and `lastfm-img.freetls.fastly.net`, the one served in 2026-12) and `thumb.wikimedia.org` / `upload.wikimedia.org`; never a `*.fastly.net` wildcard. Load images with `crossOrigin="anonymous"`.
- **Licenses (decided 2026-12-09):** accept CC0, public domain, CC BY and CC BY-SA (any version/port), in the app **and** in exports, always credited. Skip everything else (GFDL-only, unknown). Wikimedia requests use `WIKIMEDIA_USER_AGENT` (falls back to `LASTFM_USER_AGENT`).

## Security and privacy (non-negotiable)

- Never ask for or handle user passwords (especially Qobuz or any streaming service).
- Secrets live in `.env.local` and Vercel env vars; never commit them. The Last.fm **shared secret** must never reach the browser or git.
- Process data in the browser; do not store listening histories on the server; no DB by default. Local-only persistence (IndexedDB) must be opt-in.
- Strict CSP, pinned dependencies (lockfile, `npm audit`), no third-party analytics/trackers. The CSP and the other security headers live in `vercel.json` (single source): `vite preview` reads and serves them, so test with `npm run build && npm run preview`, never `vite dev` (its React refresh preamble is inline). Scripts are `self` only; `style-src` allows `unsafe-inline` because Radix Dialog's scroll lock injects a `<style>` tag. `blob:` is allowed for images and media (export previews). Adding an external host means editing the CSP.
- Share links (if added later): aggregated data only, random IDs, expiry, explicit consent.
- Do not use platform trademarks as product names ("Wrapped", Spotify, Qobuz, Last.fm in branding). Include a non-affiliation notice.

## Planned structure

```
src/
  api/            # client-side data layer: HTTP client, typed methods, TanStack Query hooks
  sources/        # adapters -> common event model (lastfm first)
  stats/          # pure stats engine + tests
  scenes/         # R3F scenes driven by time t
  ui/             # screens, routes, components (router config in src/router.tsx)
  export/         # image and video export
api/              # Vercel serverless functions (Last.fm proxy; also mounted by the Vite dev server)
```

## Roadmap (in order)

1. Typed Last.fm client (pagination, throttling, errors), tested against the owner's own account.
2. Stats engine with fixtures.
3. Level 1 "Top" screen + first R3F scene.
4. Level 2 full recap.
5. Image export, then video export.
6. Apple Music via MusicKit JS (needs server-signed developer token; history is limited and endpoints have been unstable).
7. Qobuz: pending reply to an email to api@qobuz.com requesting partner credentials. Until then, Qobuz works only via Last.fm/ListenBrainz scrobbling.

## Open items to verify before relying on them

- Behavior of Last.fm when a user's listening history is private (error shape, how to message it).
- Resolved: cover art and artist photos, see "Images" above.
- Resolved: `vite dev` does not run `api/` functions by itself, so `vite.config.ts` mounts the handlers of `api/lastfm.ts` and `api/artist-images.ts` as dev middleware (add new functions there too); `npm run dev` works without the Vercel CLI.
- Spotify Web API is heavily restricted in Development Mode (Premium owner, few authorized users), so direct Spotify login is not planned.
- Whether Qobuz exposes a listening-history endpoint at all.

## Conventions

- **All user-facing text in the app is Spanish** (copy, page titles, aria-labels, URL period slugs), with `Intl` formatting in `es` and `<html lang="es">`. Code, comments, commits and the README stay in English.

- TypeScript strict mode. Small, typed modules. Prefer pure functions.
- Run tests and type-check before declaring work done.
- Ask before adding dependencies that change the stack above.
