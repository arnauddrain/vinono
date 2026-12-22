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

## Production

Every push to `main` that passes CI publishes the image to
`ghcr.io/arnauddrain/vinono` (tags `latest` and `sha-<commit>`), then deploys it over SSH:
the workflow copies `docker-compose.yml` to the server and runs `docker compose pull && up -d`.
Traefik routes the domain set in the server's `.env` (`VINONO_DOMAIN`) to the container (port 3000, never published on the host).

- Basic auth is only safe over HTTPS, which Traefik provides.
- Data (SQLite database, later the label photos) lives in the `vinono-data` volume, mounted at
  `/data`. Migrations are applied on startup.
- The app refuses to start without the credentials.
- `GET /api/health` is public and checks the database. The Docker healthcheck and the deploy
  job use it.

### One-time server setup

1. Create the deploy directory and a `.env` in it (copy `.env.example`, set the credentials
   and `VINONO_DOMAIN`).
2. Authorize the deploy SSH public key for a user that can run `docker`.

GitHub repository secrets used by the deploy job:

| Secret               | Content                                            |
| -------------------- | -------------------------------------------------- |
| `DEPLOY_HOST`        | Server address                                     |
| `DEPLOY_USER`        | SSH user (member of the `docker` group)            |
| `DEPLOY_PATH`        | Directory holding `docker-compose.yml` and `.env`  |
| `DEPLOY_SSH_KEY`     | Private key of the deploy key pair (no passphrase) |
| `DEPLOY_KNOWN_HOSTS` | Server host keys (`ssh-keyscan <host>`)            |
| `DEPLOY_DOMAIN`      | Public domain, for the post-deploy health check    |

### Rollback

On the server, set `VINONO_TAG=sha-<commit>` in `.env`, then `docker compose up -d`. Remove
the line to follow `latest` again.

### Running the image locally

```sh
docker build -t vinono .
docker run --rm -p 3000:3000 --env-file .env vinono
```

## Configuration

| Variable              | Default            | Notes                                 |
| --------------------- | ------------------ | ------------------------------------- |
| `BASIC_AUTH_USER`     |                    | Required in production                |
| `BASIC_AUTH_PASSWORD` |                    | Required in production                |
| `PORT`                | `3000`             |                                       |
| `DATABASE_PATH`       | `./data/vinono.db` | `/data/vinono.db` in the Docker image |
| `NODE_ENV`            | `development`      | `production` in the Docker image      |
