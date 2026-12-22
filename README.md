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
<br>**[Website and live demo](https://timurcravtov.github.io/Crimson/)**
<br>[Features](#features) · [Screenshots](#screenshots) · [Install](#install) · [Quick start](#quick-start) · [Scripts](#scripts) · [Privacy](#privacy)

</div>

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Install](#install)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Self-hosting](#self-hosting)
- [Privacy](#privacy)
- [Built with](#built-with)

## Features

- **Today** — A flower dial with one petal per cycle day (tap a petal to look at that day), a countdown to your next period, quick period logging, mood faces, flow, and upcoming dates.
- **Calendar** — Logged period days shaded by flow, predicted days, fertile window, and estimated ovulation. Tap a date to see it, then log or edit.
- **Insights** — Average cycle and period lengths, your recent cycles side by side, and which cycle days each symptom shows up on.
- **Calendar export** — Period, fertile window, and ovulation as `M`, `F` and `O :: Crimson`: a one-time `.ics` file, or links that stay up to date with your own server.
- **Partner** — A tab for inviting a partner to a private page, opened from a QR code. You choose what it shows and see it as they do.
- **Themes** — System, Ash, Graphite, and Black: neutral grays with a crimson accent.
- **Backup** — Export and import JSON backups.

## Screenshots

<p align="center">
  <img src="docs/screenshots/today-light.png" width="180" alt="Today, light theme">
  <img src="docs/screenshots/calendar-light.png" width="180" alt="Calendar, light theme">
  <img src="docs/screenshots/log-light.png" width="180" alt="Day log, light theme">
  <img src="docs/screenshots/insights-light.png" width="180" alt="Insights, light theme">
</p>
<p align="center">
  <img src="docs/screenshots/today-dark.png" width="180" alt="Today, dark theme">
  <img src="docs/screenshots/calendar-dark.png" width="180" alt="Calendar, dark theme">
  <img src="docs/screenshots/log-dark.png" width="180" alt="Day log, dark theme">
  <img src="docs/screenshots/insights-dark.png" width="180" alt="Insights, dark theme">
</p>

## Install

Get the latest version from [Releases](https://github.com/TimurCravtov/Crimson/releases/latest). On Windows, run the `-setup.exe`. Windows may say "Windows protected your PC" because the installer has no paid certificate: choose "More info", then "Run anyway".

Every file has a signed build attestation, so you can check that it was built from this repository:

```bash
gh attestation verify <file> --repo TimurCravtov/Crimson
```

How releases are made is in [docs/releasing.md](docs/releasing.md).

## Quick start

```bash
npm install
npm run dev:web      # Browser mode (http://127.0.0.1:1431)
npm run app          # Desktop app via Tauri (dev server on http://127.0.0.1:1430)
```

## Demo data

The website's demo and a dev server opened with `?mock=luteal`, `period`, `fertile`, `late` or `empty` run on made-up data in memory (`src/lib/cycle/mock.ts`). Every other build keeps your real log.

## Website

The site lives in `website/` (Astro) and is published to GitHub Pages on every push to `main` that touches it or the app. The web app is its live demo.

```bash
cd website && npm install
npm run app          # Build the web app for the demo
npm run dev          # http://localhost:4321/Crimson
```

## Scripts

- `npm run dev` — Start Vite dev server on `http://127.0.0.1:1430`
- `npm run dev:web` — Start browser-only mode on `http://127.0.0.1:1431`
- `npm run build` — Build frontend into `dist/`
- `npm run build:web` — Build browser-only app into `dist-web/`
- `npm run check` — Run `svelte-check` type checking
- `npm run app` — Run Tauri desktop app in dev mode
- `npm run icon` — Regenerate app, web, dev, and Android icons from `src/assets/icon-source.png`

## Self-hosting

Calendar links and partner sharing need a small Go server that you run yourself. It also serves the web app. With Docker:

```bash
cd server && cp .env.example .env   # then set CRIMSON_PASSWORD and CRIMSON_DOMAIN
docker compose --profile https up -d --build
```

Details are in [server/README.md](server/README.md).

## Privacy

All logs and settings stay locally on your device (`localStorage` in the browser and `crimson-data.json` in Tauri's app data directory). There are no accounts or trackers, and nothing is uploaded unless you connect your own server. Then only the dates and details you switch on are sent to it, never your notes or flow.

## Built with

- [Svelte 5](https://svelte.dev/) & [Vite](https://vite.dev/)
- [Tauri 2](https://v2.tauri.app/) & [Rust](https://www.rust-lang.org/)
- TypeScript
- Go (the optional server)
