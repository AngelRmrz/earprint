# Earprint

Your listening fingerprint. **earprint** turns your listening history into an animated, shareable recap: top artists, tracks and albums, and (soon) a full recap with listening patterns, exportable as an image or a short video.

> **Status:** early development. Not affiliated with, endorsed by, or sponsored by Last.fm, Spotify, Qobuz, Apple or any other music service. All trademarks belong to their owners.

## How it works

earprint reads your public [Last.fm](https://www.last.fm) listening history. You enter your Last.fm username, pick a time period, and get your recap.

Don't have a Last.fm account? Create one, then connect your streaming service so your plays get recorded:

- **Spotify:** connect your Spotify account from your Last.fm settings.
- **Qobuz:** use a player that supports scrobbling to Last.fm or ListenBrainz.

Last.fm only records what you listen to **after** you connect, so your first recap will cover the time since then.

## Two levels

1. **Top (instant):** your top artists, tracks and albums for the last 7 days, 1, 3, 6 or 12 months, or all time.
2. **Full recap:** richer stats built from individual plays (listening hours, streaks, patterns).

Both levels feature animated 3D scenes and can be exported as an image or video.

## Privacy by design

- No accounts and no passwords. We never ask for your streaming service credentials.
- Only public Last.fm data is read. Processing happens in your browser.
- No listening history is stored on our servers.
- No third-party trackers.

## Tech stack

- [Vite](https://vite.dev) + React + TypeScript (SPA)
- [React Three Fiber](https://r3f.docs.pmnd.rs) + drei + postprocessing for 3D
- [Framer Motion](https://motion.dev) for UI animation
- Vercel serverless functions (`api/`) for a small Last.fm proxy
- Vitest for the stats engine

## Getting started

```bash
npm install
cp .env.example .env.local   # add your Last.fm API key
npm run dev
```

To run the serverless functions locally, use the Vercel CLI (`vercel dev`).

## Roadmap

- [ ] Typed Last.fm client (pagination, throttling, error handling)
- [ ] Stats engine with tests
- [ ] Level 1: Top recap with first 3D scene
- [ ] Level 2: full recap from individual plays
- [ ] Image export, then video export
- [ ] Apple Music support (MusicKit)
- [ ] Qobuz support (pending API access)

## License

To be defined.
