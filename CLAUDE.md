# Vinono

Self-hosted wine cellar manager replacing **Vin sur Vin** (Innomatix / KLETEL, built on 4D,
unmaintained since ~2010) for a single user: my dad. It is a Christmas 2026 gift, so the
priority is **simple, reliable and deployed**, not feature-complete.

## Architecture

- **npm workspaces monorepo** (Node 24, see `.nvmrc`):
  - `apps/api`: NestJS API (global prefix `/api`)
  - `apps/web`: React + Vite client, installable as a **PWA** (no native app for now)
  - `packages/shared`: Zod schemas and types shared by the API and the web client
- **Single Docker container**: NestJS serves both the API and the static React build
  (`ServeStaticModule`, excluding `/api`). One image, one port.
- **Database: SQLite** on a Docker volume (`/data/vinono.db`).
  ORM: Drizzle + better-sqlite3, versioned SQL migrations applied on startup.
  Label photos (later) also live in `/data`.
- **Hosting**: personal server at my parents' home, exposed to the internet with a public
  domain name and HTTPS (reverse proxy). The cellar has Wi-Fi coverage, so no full offline
  mode is needed, but the PWA must still launch and show the last known list if the network drops.

## Conventions

- Strict TypeScript everywhere, ESM everywhere (`"type": "module"`).
- Code, identifiers and commit messages in English; **the user interface is in French**.
- Validate API input with the Zod schemas from `packages/shared` (single source of truth
  for data shapes).
- Tailwind CSS v4 for styling. No heavy component library.
- Tailwind v4 no longer gives buttons `cursor: pointer`. A global rule in
  `apps/web/src/index.css` restores it for `button` and `[role="button"]`. Any other
  clickable element (e.g. a `div` or `li` with `onClick`) needs the `cursor-pointer` class.
- The end user is in his sixties and not tech-savvy: big buttons, readable text, few
  screens, no jargon.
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
  timestamp. Write an entry there for every such action.
- PWA (vite-plugin-pwa): never serve `/api` from the navigation fallback
  (`navigateFallbackDenylist: [/^\/api/]`); use NetworkFirst for API GET requests.

### Authentication

The app will be exposed to the internet, so it is protected from step 1 by **HTTP Basic
authentication** on the whole site (API and static files), except `GET /api/health`,
which stays public for health checks.

- Credentials come from the `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` environment
  variables, provided by `docker-compose.yml` through an **untracked** `.env` file
  (ship a `.env.example`). Never in the Dockerfile or baked into the image.
- In production, the app refuses to start if either variable is missing.
- Compare credentials in constant time (`crypto.timingSafeEqual`).
- Only safe over **HTTPS** (handled by the reverse proxy in production).
- PWA: add `crossorigin="use-credentials"` to `<link rel="manifest">`, otherwise the
  browser fetches the manifest without credentials and installation fails.
- Later, if Basic auth gets in the way (re-prompts in the installed app), replace it with
  a real login screen and an httpOnly session cookie.

## Roadmap

1. **Foundation**: monorepo, NestJS, React/Vite, Tailwind, PWA (manifest, icons, service
   worker, update prompt), a "Vinono" logo with a wine bottle, Dockerfile +
   docker-compose, HTTP Basic auth (see above), `GET /api/health` endpoint that checks the
   database, a home page that displays it, README, GitHub Actions CI (typecheck + build +
   Docker build).
2. **Get the Vin sur Vin exports** (CSV, one file per table) into `import/raw/`,
   which is **not committed** (personal data, add it to `.gitignore`).
3. **Data model and CRUD** derived from the CSVs: wines, bottles/stock, locations,
   producers, movements (in/out), tastings. Basic REST routes + simple screens (list with
   search/filters, wine detail, add/remove bottles).
4. **Deployment**: deploy to the server (docker compose + HTTPS reverse proxy), deployment
   pipeline, automated **backups** of `/data` (consistent SQLite copy with `.backup`,
   rotation, off-server copy).
5. **Data import**: idempotent script that reads `import/raw/*.csv` and fills the database.
   Beware: 4D exports on Windows are often **Windows-1252** encoded, sometimes
   **tab-separated**, with French-formatted dates: detect the encoding, don't assume UTF-8.
   Output a report (rows imported, rows skipped and why).
6. **UX**: rework the ergonomics after feedback from the real user.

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
