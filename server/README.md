# Crimson server

One small Go program, standard library only. It serves the web app, the calendar links and the partner page, and keeps
one JSON file per connected app in a Docker volume.

## Run it

You need Docker and a domain that points at your server.

```bash
cp .env.example .env
```

Set `CRIMSON_PASSWORD` (at least 12 characters) and `CRIMSON_DOMAIN`, then:

```bash
docker compose --profile https up -d --build
```

Caddy gets the https certificate by itself, and needs ports 80 and 443.

**Already have a reverse proxy?** Leave out `--profile https` and point the proxy at `127.0.0.1:8080` (`CRIMSON_PORT`
changes the port). Turn off its access log for `/cal/`, because calendar links carry their secret in the address.

Then open Crimson, go to Settings, Your server (or the Partner tab), and enter the address and the password.

## What it stores

- The dates for the calendar, and what is switched on for the partner: cycle dates, and today's mood or symptoms if chosen.
  The server can read these. Notes, flow and the full log are never sent.
- Links and keys only as hashes. "Replace the link" and "Remove partner" make the old one stop working at once.
- "Disconnect and delete" removes everything of that app from the server.

Logs made in the web app stay in that browser. The server does not back them up or sync them between devices.

## Calendar colors

Events are named `M`, `F` and `O :: Crimson` and carry red, green and orange. Many calendar apps ignore the color of single
events in a subscription. There, add the period, fertile and ovulation links as three calendars and give each its color.
How often a calendar app checks a link is up to that app; some take a day.

## Backup and update

Back up the `crimson_data` volume. To update:

```bash
git pull && docker compose --profile https up -d --build
```

## Develop

```bash
npm run build:web
cd server && CRIMSON_PASSWORD=local-password go run .
```

The app is then on `http://127.0.0.1:8080`. Run the tests with `go test ./...`.
