# Smart Library

A full-stack **Library** management system built as a `pnpm` native-ESM monorepo with **Next.js 16** (`apps/web`), **NestJS 12** (`apps/api`), **PostgreSQL 17 + Prisma 7**, and a shared **Zod v4** contract package (`packages/shared`).

It supports Guest catalog browsing, Member registration/login, instant book borrowing (3 concurrent loans max, 14-day `Africa/Cairo` due date), Librarian-only book returns, and automated overdue fine tracking (`5 EGP/day`) and settlement—with **English (LTR) / Arabic (RTL)** i18n and **Dark / Light** themes.

---

## Documentation

- **Product Requirements:** [`PRDs/`](./PRDs/) (`P001`–`P005`)
- **Technical Decision Records:** [`TDRs/`](./TDRs/) (`T001`–`T007`)
- **Engineering Specs:** [`Engineering/`](./Engineering/)
  - [System & Codebase Architecture](./Engineering/architecture.md)
  - [Database Design](./Engineering/database.md)
  - [REST API Contracts](./Engineering/api-contracts.md)
  - [Design System](./Engineering/design-system/README.md)
- **Implementation Tasks:** [`tasks/README.md`](./tasks/README.md)

---

## Monorepo Structure

```text
.
├── .github/workflows/ci.yml    # GitHub Actions CI (Node 24 + pnpm + Postgres 17; manual Playwright E2E)
├── apps/
│   ├── api/                    # NestJS 12 REST API (Prisma 7, Vitest, Dockerfile)
│   └── web/                    # Next.js 16 frontend (TanStack Query, next-intl, Tailwind v4, Dockerfile, vercel.json)
├── packages/
│   └── shared/                 # Pre-compiled ESM Zod v4 schemas, types, constants & error codes
├── e2e/                        # Full-stack Playwright browser E2E tests (Chromium default)
├── docker-compose.yml          # Local PostgreSQL 17 dev & test databases
├── docker-compose.prod.yml     # Production stack (postgres + api + web)
└── render.yaml                 # Render Blueprint for apps/api Docker web service (Free tier)
```

---

## Prerequisites

- **Node.js 24 LTS** — pinned in [`.nvmrc`](./.nvmrc) (`>=24 <25`)
- **pnpm 12.4.2** — pinned via `packageManager` in [`package.json`](./package.json) (enable with `corepack enable`)
- **Docker & Docker Compose** — for local PostgreSQL 17 and production containers

---

## Local Development Setup

### 1. Configure Environment Variables

Copy the example environment file to `.env`:

```bash
cp .env.example .env
```

### 2. Start Local PostgreSQL 17

```bash
docker compose up -d
```

This starts PostgreSQL 17 (`postgres:17-alpine`) on port `5432` and automatically initializes both the primary database (`mini_library`) and test database (`mini_library_test`) via [`docker/postgres/init-test-db.sql`](./docker/postgres/init-test-db.sql).

### 3. Install Dependencies & Build Shared Package

```bash
pnpm install
pnpm --filter @mini-library/shared build
```

### 4. Generate Prisma Client, Run Migrations & Seed

```bash
pnpm --filter @mini-library/api prisma:generate
pnpm --filter @mini-library/api prisma:migrate
pnpm --filter @mini-library/api prisma:seed
```

To prepare the test database (`TEST_DATABASE_URL`) for API integration tests and Playwright E2E tests, also deploy migrations to it:

```bash
# Bash / zsh
DATABASE_URL="postgresql://mini_library:mini_library_dev@localhost:5432/mini_library_test?schema=public" \
  pnpm --filter @mini-library/api prisma:migrate:deploy
```

```powershell
# PowerShell
$env:DATABASE_URL="postgresql://mini_library:mini_library_dev@localhost:5432/mini_library_test?schema=public"
pnpm --filter @mini-library/api prisma:migrate:deploy
Remove-Item Env:DATABASE_URL
```

### 5. Default Seeded Librarian Account

Running `prisma:seed` creates an idempotent initial **Librarian** account (configurable via `.env`) and sample catalog books:

| Field         | Default Value (`.env.example`) |
| :------------ | :----------------------------- |
| **Full Name** | `Library Admin`                |
| **Email**     | `librarian@minilibrary.local`  |
| **Password**  | `ChangeMe123!`                 |

### 6. Start the Development Servers

```bash
pnpm dev
```

- **Web App (`apps/web`):** `http://localhost:3000` (proxies `/api/*` to `API_BASE_URL`)
- **REST API (`apps/api`):** `http://localhost:3001`
- **API Health Check:** `GET http://localhost:3001/api/health`

You can also run each app individually with `pnpm dev:api` or `pnpm dev:web`.

---

## Environment Variables

All supported variables are documented in [`.env.example`](./.env.example):

| Variable                   | Default (`.env.example`)                                                                    | Description                                                                                      |
| :------------------------- | :------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------- |
| `POSTGRES_USER`            | `mini_library`                                                                              | PostgreSQL username for Docker Compose                                                           |
| `POSTGRES_PASSWORD`        | `mini_library_dev`                                                                          | PostgreSQL password for Docker Compose                                                           |
| `POSTGRES_DB`              | `mini_library`                                                                              | Primary PostgreSQL database name                                                                 |
| `POSTGRES_TEST_DB`         | `mini_library_test`                                                                         | Test PostgreSQL database name                                                                    |
| `POSTGRES_PORT`            | `5432`                                                                                      | Host port mapped to local PostgreSQL container                                                   |
| `DATABASE_URL`             | `postgresql://mini_library:mini_library_dev@localhost:5432/mini_library?schema=public`      | Primary PostgreSQL connection string used by `apps/api` and Prisma CLI                           |
| `TEST_DATABASE_URL`        | `postgresql://mini_library:mini_library_dev@localhost:5432/mini_library_test?schema=public` | Isolated test PostgreSQL connection string for API integration & Playwright E2E tests            |
| `SEED_LIBRARIAN_FULL_NAME` | `Library Admin`                                                                             | Full name for the seeded Librarian account                                                       |
| `SEED_LIBRARIAN_EMAIL`     | `librarian@minilibrary.local`                                                               | Email for the seeded Librarian account                                                           |
| `SEED_LIBRARIAN_PASSWORD`  | `ChangeMe123!`                                                                              | Password for the seeded Librarian account                                                        |
| `NODE_ENV`                 | `development`                                                                               | Runtime environment (`development`, `test`, `production`)                                        |
| `PORT`                     | `3001`                                                                                      | Port that `apps/api` listens on                                                                  |
| `API_PORT`                 | `3001`                                                                                      | Host port mapped to `api` in `docker-compose.prod.yml`                                           |
| `JWT_SECRET`               | `local-dev-jwt-secret-change-me-1234`                                                       | Signing secret for `HttpOnly` JWT session cookies (minimum 16 characters; replace in production) |
| `CORS_ORIGIN`              | `http://localhost:3000`                                                                     | Comma-separated allowed CORS origins for `apps/api`                                              |
| `COOKIE_SECURE`            | `false`                                                                                     | Set `true` when serving over HTTPS in production; `false` for local HTTP                         |
| `WEB_PORT`                 | `3000`                                                                                      | Host port mapped to `web` in `docker-compose.prod.yml`                                           |
| `API_BASE_URL`             | `http://localhost:3001`                                                                     | Upstream API URL used by Next.js `/api/*` rewrites                                               |
| `DOCKER_API_BASE_URL`      | `http://api:3001`                                                                           | Internal Docker network API URL used by `web` in `docker-compose.prod.yml`                       |

Playwright E2E tests also support optional `E2E_API_PORT` (default `3001`) and `E2E_WEB_PORT` (default `3000`) overrides in [`playwright.config.ts`](./playwright.config.ts).

---

## Workspace Scripts

### Root Scripts (`package.json`)

| Command             | Description                                                                                    |
| :------------------ | :--------------------------------------------------------------------------------------------- |
| `pnpm dev`          | Run `apps/api` and `apps/web` concurrently in watch mode                                       |
| `pnpm dev:api`      | Run `apps/api` only (`nest start --watch`)                                                     |
| `pnpm dev:web`      | Run `apps/web` only (`next dev --turbopack`)                                                   |
| `pnpm lint`         | Run ESLint across the root and all workspaces                                                  |
| `pnpm format`       | Format all supported files with Prettier                                                       |
| `pnpm format:check` | Verify Prettier formatting without modifying files                                             |
| `pnpm typecheck`    | Run TypeScript typechecking across all workspaces and `tsconfig.e2e.json`                      |
| `pnpm test`         | Run Vitest suites across `packages/shared`, `apps/api` (unit + PostgreSQL E2E), and `apps/web` |
| `pnpm test:e2e`     | Run the full-stack Playwright browser E2E suite (`e2e/`)                                       |
| `pnpm build`        | Build all workspaces (`packages/shared`, `apps/api`, `apps/web`)                               |

### Database Scripts (`apps/api`)

| Command                                                 | Description                                                           |
| :------------------------------------------------------ | :-------------------------------------------------------------------- |
| `pnpm --filter @mini-library/api prisma:generate`       | Generate the Prisma 7 client                                          |
| `pnpm --filter @mini-library/api prisma:migrate`        | Create and apply migrations in development (`prisma migrate dev`)     |
| `pnpm --filter @mini-library/api prisma:migrate:deploy` | Apply existing migrations non-interactively (`prisma migrate deploy`) |
| `pnpm --filter @mini-library/api prisma:seed`           | Run the idempotent Librarian and catalog seed script                  |

---

## Running Playwright E2E Tests

Install the Chromium browser binary once:

```bash
pnpm exec playwright install chromium
```

Ensure PostgreSQL 17 is running, `TEST_DATABASE_URL` is migrated, and run:

```bash
pnpm test:e2e
```

[`playwright.config.ts`](./playwright.config.ts) automatically starts `apps/api` (pointing at `TEST_DATABASE_URL`) and `apps/web` before executing the browser test suite under `e2e/`.

---

## Production Docker Stack

[`docker-compose.prod.yml`](./docker-compose.prod.yml) builds and runs the full production stack (`postgres`, `api`, `web`) with container health checks:

```bash
# Build images and start the production stack
docker compose -f docker-compose.prod.yml up --build -d

# Check container health status
docker compose -f docker-compose.prod.yml ps

# Stop and remove containers
docker compose -f docker-compose.prod.yml down
```

Before serving traffic on a fresh production database, apply Prisma migrations (and optionally seed the initial Librarian account) against the production `DATABASE_URL`. For production deployments over HTTPS, set a strong `JWT_SECRET` (at least 16 characters) and `COOKIE_SECURE=true`.

Verify the stack is healthy:

- **API Health:** `http://localhost:3001/api/health`
- **Web App:** `http://localhost:3000`

---

## Cloud Deployment (Vercel + Render Free + Neon PostgreSQL 17)

Deploy the full stack to public HTTPS URLs at **$0/month** with platform-native GitHub auto-deploy on push to `main`:

- **Database:** **Neon Free** (PostgreSQL 17)
- **Backend (`apps/api`):** **Render Free** Docker Web Service via [`render.yaml`](./render.yaml)
- **Frontend (`apps/web`):** **Vercel** Next.js hosting via [`apps/web/vercel.json`](./apps/web/vercel.json) (proxies `/api/*` → `API_BASE_URL` so `HttpOnly` JWT cookies remain first-party over HTTPS)

### 1. Provision Neon (PostgreSQL 17) & Run One-Time Migration/Seed

1. Create a free **PostgreSQL 17** project in [Neon](https://neon.tech) and copy its **direct** connection string (including `?sslmode=require`).
2. Because Render Free does not include `preDeployCommand` or interactive shell access, run Prisma migrations and the idempotent seed **once** from your local terminal against Neon's direct connection string (using custom production Librarian credentials):

```bash
# Bash / zsh
DATABASE_URL="<neon-direct-url>" \
  pnpm --filter @mini-library/api prisma:migrate:deploy

DATABASE_URL="<neon-direct-url>" \
  SEED_LIBRARIAN_FULL_NAME="Library Admin" \
  SEED_LIBRARIAN_EMAIL="<your-librarian-email>" \
  SEED_LIBRARIAN_PASSWORD="<strong-librarian-password>" \
  pnpm --filter @mini-library/api prisma:seed
```

```powershell
# PowerShell
$env:DATABASE_URL="<neon-direct-url>"
pnpm --filter @mini-library/api prisma:migrate:deploy

$env:SEED_LIBRARIAN_FULL_NAME="Library Admin"
$env:SEED_LIBRARIAN_EMAIL="<your-librarian-email>"
$env:SEED_LIBRARIAN_PASSWORD="<strong-librarian-password>"
pnpm --filter @mini-library/api prisma:seed

Remove-Item Env:DATABASE_URL, Env:SEED_LIBRARIAN_FULL_NAME, Env:SEED_LIBRARIAN_EMAIL, Env:SEED_LIBRARIAN_PASSWORD
```

### 2. Deploy `apps/api` on Render Free (Blueprint)

1. In [Render](https://render.com), choose **New → Blueprint** and connect this GitHub repository. Render reads [`render.yaml`](./render.yaml) (`plan: free`, `branch: main`, `autoDeploy: true`, `dockerfilePath: ./apps/api/Dockerfile`, `dockerContext: .`, `healthCheckPath: /api/health`).
2. Supply the prompted environment variables:
   - `DATABASE_URL` — your Neon PostgreSQL 17 connection string (`?sslmode=require`)
   - `CORS_ORIGIN` — temporary placeholder (e.g., `https://placeholder.vercel.app`); you will update this to your real Vercel HTTPS origin in Step 3
   - `NODE_ENV=production`, `COOKIE_SECURE=true`, and a generated `JWT_SECRET` are preconfigured by `render.yaml`, and Render injects `PORT` automatically.
3. Wait for the initial deploy to finish and verify the health endpoint returns `{"status":"ok","db":"up"}`:

```bash
curl https://<your-api-service>.onrender.com/api/health
```

> **Free-tier cold start note:** Render Free spins down web services after ~15 minutes of inactivity. The first request after an idle period can take ~30–50 seconds while the container wakes up.

### 3. Deploy `apps/web` on Vercel & Cross-Wire `CORS_ORIGIN`

1. In [Vercel](https://vercel.com), click **Add New → Project** and import this GitHub repository (auto-deploys on push to `main`).
2. Configure the project settings:
   - **Root Directory:** `apps/web` (Vercel automatically picks up [`apps/web/vercel.json`](./apps/web/vercel.json), which pre-builds `@mini-library/shared` before `@mini-library/web`)
   - **Node.js Version:** `24.x`
   - **Environment Variable:** `API_BASE_URL=https://<your-api-service>.onrender.com` (no trailing slash)
3. Deploy `main` and copy the resulting Vercel HTTPS URL (`https://<your-app>.vercel.app`).
4. Return to your `mini-library-api` service on **Render → Environment**, update `CORS_ORIGIN` to `https://<your-app>.vercel.app` (exact origin, no trailing slash), and save so Render restarts with the final origin.

### 4. Post-Deploy Verification Checklist

- [ ] **API Health:** `GET https://<your-api-service>.onrender.com/api/health` and `GET https://<your-app>.vercel.app/api/health` both return HTTP `200` with `{"status":"ok","db":"up"}`.
- [ ] **Public Catalog:** Visiting `https://<your-app>.vercel.app/` loads the seeded book catalog, search, filters, and book details dialog.
- [ ] **Member Auth & Cookie:** Registering or logging in as a Member succeeds and sets the `ml_access_token` (`HttpOnly`, `Secure`, `SameSite=Lax`) cookie on the Vercel HTTPS domain.
- [ ] **Member Borrowing:** Borrowing an available book decrements available copies and appears under `/my-loans`.
- [ ] **Librarian Workspace:** Logging in with the seeded production Librarian account allows returning the loan on `/librarian/loans` and viewing/settling fines on `/librarian/fines`.

---

## CI Pipeline

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs on GitHub Actions using Node.js 24 LTS (`.nvmrc`), `pnpm`, and a `postgres:17-alpine` service container:

- **`ci` job** (automatic on `push` and `pull_request` targeting `main`, and on `workflow_dispatch`):
  - `pnpm format:check`
  - `pnpm lint`
  - `pnpm --filter @mini-library/shared build`
  - Prisma client generation and `prisma migrate deploy` (primary + test DB)
  - `pnpm typecheck`
  - `pnpm test`
  - `pnpm build`
- **`e2e` job** (manual `workflow_dispatch` only):
  - Installs Chromium (`pnpm exec playwright install --with-deps chromium`), migrates `TEST_DATABASE_URL`, builds workspaces, runs `pnpm test:e2e`, and uploads the Playwright HTML report artifact on failure.
