# TASK-018: Configure Cloud Deployment (Vercel + Render Free + Neon PostgreSQL 17)

## Metadata

- **ID:** `TASK-018`
- **Status:** Ready
- **Area:** Infra
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T002, T003, T004
- **Dependencies:** TASK-015, TASK-017

## What

- **Problem / Goal:** Prepare the repository for zero-cost cloud deployment using **Tier 1** hosting — **Vercel** (`apps/web`), **Render Free** (`apps/api` via its existing production Dockerfile), and **Neon Free** (PostgreSQL 17) — with **platform-native GitHub auto-deploy on push to `main`**, plus a complete deployment & verification runbook in `README.md`.
- **Scope (In):**
  - Add a root **`render.yaml`** Render Blueprint defining the `mini-library-api` Docker web service (`apps/api/Dockerfile`, `dockerContext: .`, `plan: free`, `branch: main`, `autoDeploy: true`, `healthCheckPath: /api/health`) and its required production environment variables (`NODE_ENV=production`, `COOKIE_SECURE=true`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`).
  - Add **`apps/web/vercel.json`** configuring Vercel's `pnpm` monorepo build for `apps/web` (installing from workspace root, pre-building `@mini-library/shared`, and building `@mini-library/web` as a Next.js app).
  - Harden `apps/web/next.config.ts` so `output: 'standalone'` is kept for Docker builds while allowing Vercel's native Next.js output (`process.env.VERCEL ? undefined : 'standalone'`), preserving the `/api/:path*` → `API_BASE_URL` rewrite proxy that keeps `HttpOnly` JWT cookies first-party over HTTPS.
  - Harden `apps/api/src/main.ts` and `apps/api/src/app.setup.ts` for cloud reverse-proxy hosting: bind explicitly to `0.0.0.0` (`app.listen(config.port, '0.0.0.0')`) and configure Express `trust proxy` (`1`) behind Render's TLS-terminating proxy.
  - Document the end-to-end **Cloud Deployment (Neon + Render + Vercel)** runbook in root `README.md`, including:
    - Neon PostgreSQL 17 provisioning and one-time `prisma:migrate:deploy` + `prisma:seed` commands against Neon's direct connection string (with custom production Librarian credentials).
    - Render Blueprint connection to GitHub (`main` auto-deploy), required secrets, and Free-tier idle cold-start behavior.
    - Vercel project import (`Root Directory: apps/web`, `main` auto-deploy) and required `API_BASE_URL` env var.
    - Cross-wiring `CORS_ORIGIN` on Render with the deployed Vercel HTTPS URL and post-deploy smoke verification (`/api/health`, catalog load, Member login/borrow, Librarian return/fine).
- **Out of Scope:**
  - Creating personal cloud accounts or entering live credentials/secrets in Neon, Render, or Vercel dashboards (performed manually by the user following the runbook).
  - GitHub Actions CD deploy workflows (explicitly opted for platform-native GitHub auto-deploy on push to `main`).
  - Paid hosting tiers, custom domain DNS provisioning, or database migration changes.
- **Acceptance Criteria:**
  - [ ] `render.yaml` exists at repository root, targets `apps/api/Dockerfile` with `dockerContext: .`, `plan: free`, `branch: main`, `autoDeploy: true`, `healthCheckPath: /api/health`, and declares all required runtime env vars without hardcoding secrets.
  - [ ] `apps/web/vercel.json` exists and configures Vercel to build `@mini-library/shared` before `@mini-library/web` in the `pnpm` monorepo.
  - [ ] `apps/web/next.config.ts` preserves `output: 'standalone'` for non-Vercel builds (Docker/local) and omits it when `process.env.VERCEL` is set, while keeping the `/api/:path*` rewrite to `API_BASE_URL`.
  - [ ] `apps/api` explicitly listens on `0.0.0.0` and enables Express `trust proxy` (`1`) in `configureApp`, with existing unit and integration tests passing.
  - [ ] `README.md` includes a clear, accurate **Cloud Deployment (Neon + Render + Vercel)** section covering Neon setup, one-time migration/seed, Render Blueprint deploy, Vercel setup, environment variable cross-wiring, and post-deploy smoke checks.
  - [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass cleanly.

## Why

All application features (`TASK-001`–`TASK-014`), production Dockerfiles (`TASK-015`), Playwright E2E coverage (`TASK-016`), and GitHub Actions CI (`TASK-017`) are complete. Adding declarative platform configs (`render.yaml`, `apps/web/vercel.json`), container/proxy hardening, and a step-by-step cloud runbook enables the user to deploy Mini Library to a public HTTPS URL at $0/month with automatic deployments on every push to `main`.

## How

1. **Harden `apps/api` for Render's Docker & TLS Proxy Environment:**
   - In `apps/api/src/app.setup.ts`, configure Express `trust proxy` (`1`) on the underlying HTTP adapter instance (`app.getHttpAdapter().getInstance().set('trust proxy', 1)`) so Render's TLS-terminating reverse proxy headers are trusted.
   - In `apps/api/src/main.ts`, update `await app.listen(config.port)` to `await app.listen(config.port, '0.0.0.0')` so the container reliably binds on all interfaces regardless of platform IPv4/IPv6 defaults.
   - Verify `apps/api/Dockerfile` already respects Render's injected `PORT` env var in both NestJS (`AppConfigService`) and `HEALTHCHECK` (already confirmed in `TASK-015`).

2. **Add `render.yaml` Blueprint at Repository Root:**
   - Define a single `web` service (`name: mini-library-api`, `runtime: docker`, `plan: free`, `branch: main`, `autoDeploy: true`, `dockerfilePath: ./apps/api/Dockerfile`, `dockerContext: .`, `healthCheckPath: /api/health`).
   - Declare environment variables:
     - `NODE_ENV`: `production`
     - `COOKIE_SECURE`: `true`
     - `DATABASE_URL`: `sync: false` (user supplies Neon PostgreSQL 17 connection string with `sslmode=require`)
     - `JWT_SECRET`: `generateValue: true`
     - `CORS_ORIGIN`: `sync: false` (user supplies deployed Vercel origin, e.g., `https://<project>.vercel.app`)
   - Note: Do not hardcode `PORT` in `render.yaml` so Render injects its managed `PORT` (default `10000`) automatically.

3. **Configure `apps/web` for Vercel Monorepo Deployment:**
   - Update `apps/web/next.config.ts` to set `output: process.env.VERCEL ? undefined : 'standalone'` so Docker builds (`apps/web/Dockerfile`) keep standalone output while Vercel uses its native Next.js build pipeline.
   - Create `apps/web/vercel.json` specifying:
     - `framework`: `"nextjs"`
     - `installCommand`: `"pnpm install --frozen-lockfile"`
     - `buildCommand`: `"cd ../.. && pnpm --filter @mini-library/shared build && pnpm --filter @mini-library/web build"`
   - Ensure `apps/web` continues reading `API_BASE_URL` in `next.config.ts` `rewrites()` so browser requests to `/api/*` stay same-origin on the Vercel HTTPS domain and `ml_access_token` (`HttpOnly`, `SameSite=Lax`, `Secure`) works without cross-site cookie issues.

4. **Document the Cloud Deployment Runbook in `README.md`:**
   - Add a **Cloud Deployment (Vercel + Render Free + Neon PostgreSQL 17)** section to `README.md` with ordered steps:
     1. **Neon (PostgreSQL 17):** Create a free PostgreSQL 17 project, copy the connection string (`?sslmode=require`), and run one-time schema deployment and idempotent seeding from a local terminal:
        - `DATABASE_URL="<neon-direct-url>" pnpm --filter @mini-library/api prisma:migrate:deploy`
        - `DATABASE_URL="<neon-direct-url>" SEED_LIBRARIAN_EMAIL="..." SEED_LIBRARIAN_PASSWORD="..." pnpm --filter @mini-library/api prisma:seed`
        *(Documented as a one-time CLI step because Render Free does not include `preDeployCommand` or interactive shell access.)*
     2. **Render Free (`apps/api`):** Connect the GitHub repo as a Blueprint (`render.yaml`), fill `DATABASE_URL` and initial `CORS_ORIGIN`, verify `GET https://<api>.onrender.com/api/health` returns `{"status":"ok","db":"up"}`, and note the ~30–50s Free-tier cold start after 15 minutes of inactivity.
     3. **Vercel (`apps/web`):** Import the GitHub repo with **Root Directory** set to `apps/web`, set `API_BASE_URL=https://<api>.onrender.com` (and pin Node.js 24.x), deploy `main`, then update `CORS_ORIGIN` on Render to the final `https://<app>.vercel.app` URL.
     4. **Post-Deploy Verification Checklist:** Confirm `/api/health`, public catalog load, Member register/login (`Secure` `HttpOnly` cookie set on Vercel domain), borrow flow, and Librarian login/return/fine settlement.

### Verification

- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` across the monorepo and confirm all pass.
- Verify `VERCEL=1 pnpm --filter @mini-library/web build` succeeds alongside the default standalone build (`pnpm --filter @mini-library/web build`).
- Validate `render.yaml` and `apps/web/vercel.json` syntax and Prettier formatting (`pnpm format:check`).

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** Updated: added `render.yaml` and `apps/web/vercel.json` to the Top-Level Repository Structure tree.
- **`Engineering/database.md`:** No change (Neon runs PostgreSQL 17 using the existing Prisma schema and migrations).
- **`Engineering/api-contracts.md`:** No change (endpoints, cookie contract, and `/api/health` remain unchanged).
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
