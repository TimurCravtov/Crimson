<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-lockup-dark.png">
  <img src="docs/assets/logo-lockup-light.png" alt="Crimson: cycle tracker emblem and wordmark" height="72">
</picture>

**Crimson :: Your private cycle tracker**

[![platforms](https://img.shields.io/badge/platforms-Windows%20%C2%B7%20Android%20%C2%B7%20Web-2d2d2d?style=flat-square)](#quick-start)
[![privacy](https://img.shields.io/badge/privacy-local--only-860b1e?style=flat-square)](#privacy)
[![built with](https://img.shields.io/badge/built%20with-Rust%20%C2%B7%20Tauri%20%C2%B7%20Svelte-2d2d2d?style=flat-square)](#built-with)

Track your cycle, flow, symptoms, and mood · predictions stay completely on your device · zero accounts
<br>[Features](#features) · [Quick start](#quick-start) · [Scripts](#scripts) · [Privacy](#privacy)

</div>

## Contents

- [Features](#features)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Privacy](#privacy)
- [Built with](#built-with)

## Features

- **Today** — Cycle dial showing your current cycle day, phase, countdown to next period, quick start/end period toggle, flow intensity, symptoms, and mood logging.
- **Calendar** — Monthly calendar showing logged period days (shaded by flow), predicted period days, fertile window, estimated ovulation, and days with symptoms or notes. Tap any date to log or edit.
- **Insights** — Average cycle and period lengths, cycle regularity range, cycle length chart, top symptoms, and period history.
- **Themes** — System, Ash, Graphite, and Black: neutral grays with a crimson accent.
- **Backup** — Export and import JSON backups anytime.

## Quick start

```bash
npm install
npm run dev:web      # Browser mode (http://127.0.0.1:1431)
npm run app          # Desktop app via Tauri (dev server on http://127.0.0.1:1430)
```

## Mock mode

The app currently runs on made-up data in memory: `MOCK` in `src/lib/cycle/mock.ts`. While it is on, nothing is read from or written to real logs. Switch states in Settings, or open the web version with `?mock=luteal`, `period`, `fertile`, `late` or `empty`.

## Scripts

- `npm run dev` — Start Vite dev server on `http://127.0.0.1:1430`
- `npm run dev:web` — Start browser-only mode on `http://127.0.0.1:1431`
- `npm run build` — Build frontend into `dist/`
- `npm run build:web` — Build browser-only app into `dist-web/`
- `npm run check` — Run `svelte-check` type checking
- `npm run app` — Run Tauri desktop app in dev mode
- `npm run icon` — Regenerate app, web, dev, and Android icons from `src/assets/icon-source.png`

## Privacy

All logs and settings stay locally on your device (`localStorage` in the browser and `crimson-data.json` in Tauri's app data directory). There are no accounts, trackers, or cloud uploads.

## Built with

- [Svelte 5](https://svelte.dev/) & [Vite](https://vite.dev/)
- [Tauri 2](https://v2.tauri.app/) & [Rust](https://www.rust-lang.org/)
- TypeScript
