# Vinono

Self-hosted wine cellar manager, installable as a PWA. Replaces Vin sur Vin.
The user interface is in French.

- `apps/api`: NestJS API (`/api`), which also serves the web build
- `apps/web`: React + Vite + Tailwind PWA
- `packages/shared`: Zod schemas shared by both

## Development

Requirements: Node 24 (`nvm use`), npm 11.

In VS Code, install the recommended extensions: files are formatted on save.

```sh
npm install
npm run dev        # API on :3000, web on http://localhost:5173 (proxies /api)
```

Without `BASIC_AUTH_USER` / `BASIC_AUTH_PASSWORD`, authentication is disabled in
development (a warning is logged). To test it locally, copy `.env.example` to `.env` and
fill it in: the dev API loads it automatically.

The development database is `apps/api/data/vinono.db` (not committed).

Other scripts:

```sh
npm run typecheck                    # all workspaces
npm run lint                         # ESLint
npm run format                       # Prettier (format:check in CI)
npm run build                        # shared, api, web
npm start                            # run the built API (serves apps/web/dist)
npm run db:generate -w @vinono/api   # new Drizzle migration from src/database/schema.ts
npm run icons -w @vinono/web         # regenerate PWA icons from apps/web/public/logo.svg
```

## Production (Docker)

```sh
cp .env.example .env   # set BASIC_AUTH_USER and BASIC_AUTH_PASSWORD
docker compose up -d --build
```

- One container, port 3000. Put it behind an HTTPS reverse proxy: Basic auth is only
  safe over HTTPS.
- Data (SQLite database, later the label photos) lives in the `vinono-data` volume, mounted at `/data`.
  Migrations are applied on startup.
- The app refuses to start without the credentials.
- `GET /api/health` is public and checks the database. The Docker healthcheck uses it.

## Configuration

| Variable              | Default            | Notes                                 |
| --------------------- | ------------------ | ------------------------------------- |
| `BASIC_AUTH_USER`     |                    | Required in production                |
| `BASIC_AUTH_PASSWORD` |                    | Required in production                |
| `PORT`                | `3000`             |                                       |
| `DATABASE_PATH`       | `./data/vinono.db` | `/data/vinono.db` in the Docker image |
| `NODE_ENV`            | `development`      | `production` in the Docker image      |
