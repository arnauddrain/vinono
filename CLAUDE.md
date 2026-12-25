# Vinono

Self-hosted wine cellar manager replacing **Vin sur Vin** (Innomatix / KLETEL, built on 4D,
unmaintained since ~2010) for a single, non-technical user. The deadline is Christmas 2026,
so the priority is **simple, reliable and deployed**, not feature-complete.

## Architecture

- **npm workspaces monorepo** (Node 24, see `.nvmrc`):
  - `apps/api`: NestJS API (global prefix `/api`)
  - `apps/web`: React + Vite client, installable as a **PWA** (no native app for now)
  - `packages/shared`: Zod schemas and types shared by the API and the web client
- **Single Docker container**: NestJS serves both the API and the static React build
  (`ServeStaticModule`, excluding `/api`). One image, one port.
- **Database: SQLite** in `/data/vinono.db`, bind-mounted from `data/` next to
  `docker-compose.yml` on the server (plain files, easy to copy and back up).
  ORM: Drizzle + better-sqlite3, versioned SQL migrations applied on startup.
  Label photos (later) also live in `/data`.
- **Hosting**: self-hosted x86_64 server running Docker, exposed to the internet behind
  **Traefik** (HTTPS, Let's Encrypt). The cellar has Wi-Fi
  coverage, so no full offline mode is needed, but the PWA must still launch and show the
  last known list if the network drops.

## Conventions

- Strict TypeScript everywhere, ESM everywhere (`"type": "module"`).
- Code, identifiers and commit messages in English; **the user interface is in French**.
- Validate API input with the Zod schemas from `packages/shared` (single source of truth
  for data shapes).
- Tailwind CSS v4 for styling. No heavy component library.
- Tailwind v4 no longer gives buttons `cursor: pointer`. A global rule in
  `apps/web/src/index.css` restores it for `button` and `[role="button"]`. Any other
  clickable element (e.g. a `div` or `li` with `onClick`) needs the `cursor-pointer` class.
- The end user is not tech-savvy: big buttons, readable text, few screens, no jargon.
- Keep the project small: no "just in case" abstractions.

## Technical notes

- Current versions (Dec 2026): NestJS 12, Vite 8, React 19, Tailwind 4, TypeScript 7.
  TypeScript 7 works with Nest decorators (`experimentalDecorators` +
  `emitDecoratorMetadata`). The API is built with plain `tsc`, without the Nest CLI.
  Don't run it through tsx/esbuild: they don't emit decorator metadata, which Nest DI needs.
- TypeScript 7 (native) has no JavaScript API, so typescript-eslint can't use it. Each
  workspace builds with its own TypeScript 7. The root installs **TypeScript 6** (`~6.0`),
  used only by ESLint and the VS Code editor. Run `tsc` through workspace scripts, never
  from the root.
- Formatting: Prettier, with `prettier-plugin-tailwindcss` sorting Tailwind classes.
  Linting: ESLint with typescript-eslint's type-checked rules, plus the React Hooks and
  React Refresh rules for the web app. Run `npm run format` and `npm run lint` before
  finishing a change; CI runs `format:check`, `typecheck`, `lint` and `build`.
- `packages/shared` is a library, not an app: it is compiled to `dist/` and consumed
  through its `exports`. The API references it as a TypeScript project reference, so
  `tsc -b` in the API (including its watch mode in `npm run dev`) builds it too. Build info
  files live in `dist/`, so deleting `dist/` forces a full rebuild.
- npm 11 gates install scripts with `allowScripts` in the root `package.json`.
  `better-sqlite3` is **denied** on purpose: it ships prebuilt binaries for linux/darwin/win32,
  and its `node-gyp rebuild` script would only require Python and a compiler. `esbuild` is allowed.
- Docker image: `node:24-slim` (glibc, for better-sqlite3 prebuilt binaries), multi-stage
  build. The final image gets its dependencies from `npm ci --omit=dev --workspace=@vinono/api`
  in a dedicated stage, plus the built `dist/` folders. It runs as the non-root `node` user.
- Drizzle migrations live in `apps/api/drizzle/` (generate with `npm run db:generate -w @vinono/api`).
  Never generate an empty custom migration: better-sqlite3 rejects an SQL file with no statement.
- The `logs` table journals important user actions (create, update, delete), with a
  timestamp. Write an entry there for every such action. The user reads them in Réglages →
  Historique (`GET /api/logs`, paginated by the server, 100 per page): a new entity type or
  field needs its French label in `apps/web/src/logText.ts`.
- Deployment: on each push to `main` that passes CI, GitHub Actions publishes the image to
  GHCR (public, `latest` + `sha-<commit>`) and deploys over SSH as the dedicated
  `vinono-deploy` user (`docker compose pull && up -d`). Server address, user, path and
  keys are GitHub secrets, and the domain is `VINONO_DOMAIN` in the server's `.env`
  (`DEPLOY_DOMAIN` secret for CI): never commit any of them (the repository is public). Traefik routing
  is done with labels in `docker-compose.yml` (`websecure` entrypoint, `myresolver`
  certificate resolver, HTTP redirected through `redirect-to-https@docker`).
- PWA (vite-plugin-pwa): never serve `/api` from the navigation fallback
  (`navigateFallbackDenylist: [/^\/api/]`); use NetworkFirst for API GET requests.

### Authentication

The app is exposed to the internet. Every API route requires a **session cookie**, except
`GET /api/health` (health checks) and `POST /api/auth/login|logout`.

- Login screen in the app → `POST /api/auth/login` sets `vinono_session`: httpOnly,
  Secure in production, SameSite=Lax, valid one year. Stateless token
  (`<expiry>.<HMAC>`), signed with a key derived from the credentials: changing the
  password logs everyone out, and no extra secret is needed.
- Static files (app shell, `sw.js`, manifest, icons) are **public**: they hold no data, and
  the installed PWA must be able to update itself and show the login screen. This is why
  HTTP Basic auth was dropped: in the installed iOS app it blocked service worker updates.
- Any 401 from the API makes the web app show the login screen (`UNAUTHORIZED_EVENT`).
  API 401s are JSON, without `WWW-Authenticate`, so no browser credentials prompt.
- Credentials come from the `AUTH_USER` and `AUTH_PASSWORD` environment
  variables, provided by `docker-compose.yml`
  through an **untracked** `.env` file (ship a `.env.example`). Never in the Dockerfile or
  baked into the image.
- The app refuses to start if either variable is missing, **in development too**
  (authentication is always on). In development they come from the root `.env`, loaded by
  the API's `dev` and `start` scripts.
- Compare credentials in constant time; a failed login waits 1 second.
- Only safe over **HTTPS** (Traefik in production).
- iOS: the installed app has its own cookies, separate from Safari: log in once inside it.

## Roadmap

1. **Foundation**: monorepo, NestJS, React/Vite, Tailwind, PWA (manifest, icons, service
   worker, update prompt), a "Vinono" logo with a wine bottle, Dockerfile +
   docker-compose, authentication (see above), `GET /api/health` endpoint that checks the
   database, a home page that displays it, README, GitHub Actions CI (typecheck + build +
   Docker build).
2. **Get the Vin sur Vin exports** (done): one `.txt` file per table (`cave`, `producteur`,
   `degustations`, `cepages`, `millesimes`, `associations`, `vocabulaire`), to be placed in
   `import/raw/`, which is **not committed** (personal data, already in `.gitignore`).
3. **Data model and CRUD** derived from the CSVs: wines, bottles/stock, locations,
   producers, movements (in/out), tastings. Basic REST routes + simple screens (list with
   search/filters, wine detail, add/remove bottles).
4. **Deployment**: deploy to the server (docker compose + HTTPS reverse proxy), deployment
   pipeline, automated **backups** of `/data` (consistent SQLite copy with `.backup`,
   rotation, off-server copy).
5. **Data import**: idempotent script that reads `import/raw/*.csv` and fills the database.
   Observed format: **UTF-8 with BOM**, **tab-separated** with a header row, CRLF line
   endings, lone CR line breaks inside some text fields (remarks). French dates with
   2-digit years (`04/01/15`), decimal commas (`7,5`), booleans `Vrai`/`Faux`, some
   columns duplicated in francs and euros.
   Output a report (rows imported, rows skipped and why).
6. **UX**: rework the ergonomics after feedback from the real user.

## Data model decisions (from the exports)

- **One wine record per purchase line** of `cave.txt` (as in Vin sur Vin): same wine and
  vintage bought twice = two records. Quantities: bought, drunk, remaining (= bought − drunk).
- Import **all** lines, including fully drunk wines (history). The list offers "En cave"
  (default) and "Toutes".
- Location: rack (`Casier`) and shelf (`Etagère`) are free text, kept as-is (odd values like
  `&` or `à part` included). The cellar (`Cave Principale`, `Fort-Mahon`) is picked from the
  `cellars` table, managed in Réglages and referenced by `wines.cellar_id`. Deleting a cellar that holds
  wines requires a target cellar for them. Logs keep the cellar name, not its id.
- Never let drizzle-kit rebuild `wines` in a migration (`DROP TABLE`): foreign keys are on
  inside migrations, so it would unlink every tasting. Prefer `ADD`/`DROP COLUMN`.
- Drinking window from `Apogée` (min) and `Apogée Max`: "À garder" before min, "À boire"
  between min and max, "À boire vite" (past max).
- Keep purchase price and current value (per bottle, euros) when present.
- Dropped: tasting notes (Vue, Nez, Gout, Global, Note sur 20), Coup de coeur, A commander,
  franc columns, Rang, Elevage (all empty). Sparse fields (Température, Alcool, Flacon,
  Cépage) are appended to the remarks.
- The **default cellar** is a setting (`settings` table, one row, shared by all devices): the list
  opens on it and new wines are prefilled with it. The cellar, search, filters
  and sort of the list are plain React state: they reset when leaving the page, on purpose.
- Producers: matched to wines by name, case-insensitive; create the missing ones.
- `degustations.txt` is the **log of opened bottles** (date, guests, occasion, dishes,
  bottle count), filled each time a bottle is opened. The export has **no link to the
  wine**: import it as an unlinked journal; links may be restored by hand later.
- Imported tastings have `affects_stock = false`: their bottles are already counted in the
  wines' `bottles_drunk`, so linking them to a wine (from the tasting edit screen) or
  deleting them never changes the stock. Tastings created in Vinono have `affects_stock = true`.
- The initial import is a one-shot: a `.db` file built locally (migrations applied, then filled
  from the exports) and uploaded once to the production `data/` folder, before the user starts.
- Main screen: the cellar list, to search for a wine and open it. The wine's page has the
  primary actions: **take out a bottle** (records a tasting: date, guests, occasion, dishes,
  all optional) and **add bottles**. The other screen used daily is the tastings journal.
- Reference data shipped with Vin sur Vin (food pairings, grape varieties, vintage chart,
  glossary) is Innomatix's content: never commit it; not imported for Christmas.

## Vin sur Vin features (reference)

Reconstructed from product pages and reviews; the exact list will be confirmed by the
exports and screenshots of the software.

- Cellar book: wine records (name, type/color, appellation, region, producer, vintage,
  grape variety, price, quantities), scanned label on the record
- Two modes: beginner / advanced
- Location of each bottle on a plan or photo of the cellar
- Aging / drinking window tracking (when to open each bottle)
- Tastings, producers
- Built-in reference data: food and wine pairings, grape varieties, regions, INAO appellations
- Vintage chart, tasting glossary

**Christmas priority**: cellar book, search/filters, bottles in/out, drinking window,
import of the old data. The cellar plan, food pairings and glossary come later.
