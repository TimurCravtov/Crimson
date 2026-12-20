# Crimson

A lightweight, private, cross-platform period tracker built with Svelte 5, Vite, TypeScript, and Tauri 2 (following the same project layout as Readahead).

## Features

- **Today** — Cycle dial showing your current cycle day, phase, countdown to next period, quick start/end period toggle, flow intensity, symptoms, and mood logging.
- **Calendar** — Monthly calendar showing logged period days (shaded by flow), predicted period days, fertile window, estimated ovulation, and days with symptoms or notes. Tap any date to log or edit.
- **Insights** — Average cycle and period lengths, cycle regularity range, cycle length chart, top symptoms, and period history.
- **Privacy-first** — All data stays locally on your device. Export or import JSON backups anytime.
- **Themes** — System, Light, Dark, Sepia, Midnight, and Black.

## Quick start

```bash
npm install
npm run dev:web      # Browser mode (http://127.0.0.1:1431)
npm run app          # Desktop app via Tauri (dev server on http://127.0.0.1:1430)
```

## Scripts

- `npm run dev` — Start Vite dev server on `http://127.0.0.1:1430`
- `npm run dev:web` — Start browser-only mode on `http://127.0.0.1:1431`
- `npm run build` — Build frontend into `dist/`
- `npm run build:web` — Build browser-only app into `dist-web/`
- `npm run check` — Run `svelte-check` type checking
- `npm run app` — Run Tauri desktop app in dev mode
- `npm run icon` — Regenerate app, web, and Android icons from `src/assets/icon-source.png`
