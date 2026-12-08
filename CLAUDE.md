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
- **3D:** React Three Fiber + drei + postprocessing. **UI animation:** Framer Motion.
- **Styling and UI primitives:** Tailwind CSS v4 (via `@tailwindcss/vite`, design tokens in `@theme` inside `src/index.css`) + Radix UI (unified `radix-ui` package) for accessible, unstyled primitives (dialogs, selects, tabs, etc.), styled with Tailwind. Fonts (Fredoka, Inter) self-hosted via `@fontsource-variable/*`; never load fonts or assets from third-party CDNs. No other component/CSS libraries.
- **Server:** only small Vercel serverless functions in `api/` (Last.fm proxy with edge caching; later, Apple Music developer-token signing).
- **Data fetching:** TanStack Query. Components never call `fetch`; they use the hooks in `src/api/` (e.g. `useTopArtists`, `useRecentPlays`). The only HTTP call lives in `src/api/lastfm/client.ts`, which talks to our proxy (`/api/lastfm`), never to Last.fm directly. Retries/backoff are configured in `src/api/queryClient.ts`.
- **Tests:** Vitest for the stats engine.
- **Export:** image first, then video (MediaRecorder first, WebCodecs only if MP4 is needed).

## Architecture rules

- Normalize everything into a common event model: `{ track, artist, album, playedAt, durationMs?, source }`. Source adapters (`lastfm`, later `appleMusic`, etc.) convert into it. The stats engine and UI never touch raw API shapes.
- Stats engine = pure functions, no I/O, fully unit tested with fixtures (saved sample responses), never hitting the live API in tests.
- **Scenes are driven by a time value `t`**, not fire-and-forget animations, so the same scene works live in the app and when recorded frame by frame for video export.
- Last.fm: use `user.getTopArtists/Tracks/Albums` (periods: 7day, 1month, 3month, 6month, 12month, overall) for Level 1. Use `user.getRecentTracks` with `from`/`to` (UNIX UTC, max 200 per page, paginated) for Level 2 and exact calendar ranges.
- Throttle requests, handle Last.fm error 29 (rate limit) with backoff, show progress for large histories, and handle: user not found, private listening history, no data yet.
- Cache top-list responses at the edge to avoid hammering Last.fm. Use an identifiable User-Agent.

## Security and privacy (non-negotiable)

- Never ask for or handle user passwords (especially Qobuz or any streaming service).
- Secrets live in `.env.local` and Vercel env vars; never commit them. The Last.fm **shared secret** must never reach the browser or git.
- Process data in the browser; do not store listening histories on the server; no DB by default. Local-only persistence (IndexedDB) must be opt-in.
- Strict CSP, pinned dependencies (lockfile, `npm audit`), no third-party analytics/trackers.
- Share links (if added later): aggregated data only, random IDs, expiry, explicit consent.
- Do not use platform trademarks as product names ("Wrapped", Spotify, Qobuz, Last.fm in branding). Include a non-affiliation notice.

## Planned structure

```
src/
  api/            # client-side data layer: HTTP client, typed methods, TanStack Query hooks
  sources/        # adapters -> common event model (lastfm first)
  stats/          # pure stats engine + tests
  scenes/         # R3F scenes driven by time t
  ui/             # screens, onboarding, components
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
- Cover art: Last.fm images can be missing or low quality. Consider Cover Art Archive or iTunes Search; **check CORS**, because images without CORS taint the canvas and break video/image export.
- Resolved: `vite dev` does not run `api/` functions by itself, so `vite.config.ts` mounts `api/lastfm.ts` as dev middleware; `npm run dev` works without the Vercel CLI.
- Spotify Web API is heavily restricted in Development Mode (Premium owner, few authorized users), so direct Spotify login is not planned.
- Whether Qobuz exposes a listening-history endpoint at all.

## Conventions

- TypeScript strict mode. Small, typed modules. Prefer pure functions.
- Run tests and type-check before declaring work done.
- Ask before adding dependencies that change the stack above.
