# TASK-015: Add API Health Check Endpoint & Production Docker Packaging

## Metadata

- **ID:** `TASK-015`
- **Status:** Ready
- **Area:** Infra
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T002, T003, T004
- **Dependencies:** TASK-001, TASK-004, TASK-009, TASK-014

## What

- **Problem / Goal:** Make the completed Mini Library MVP production-buildable and container-ready by adding a public live PostgreSQL readiness endpoint (`GET /api/health`), verifying full-monorepo production builds (`pnpm build`), and adding production Dockerfiles and a separate `docker-compose.prod.yml` for `apps/api` and `apps/web` alongside PostgreSQL 17.
- **Scope (In):**
  - Add a public health check module under `apps/api/src/common/health/` (`HealthModule`, `HealthController`) exposing `@Public() @Get('health')` -> `GET /api/health`:
    - Executes a live PostgreSQL connectivity check (`SELECT 1` via `PrismaService`).
    - Returns `200 OK` with `{ status: "ok", db: "up" }` when PostgreSQL responds.
    - Returns `503 Service Unavailable` with `{ status: "degraded", db: "down" }` when PostgreSQL is unreachable.
    - Add Vitest unit and E2E tests covering both healthy (`200`) and degraded (`503`) states.
  - Verify and fix any production build issues across `packages/shared`, `apps/api`, and `apps/web` when running root `pnpm build` (including Next.js `output: 'standalone'` in `apps/web/next.config.ts` and `API_BASE_URL` runtime rewrite behavior).
  - Add `.dockerignore` and multi-stage Node 24 LTS Dockerfiles (`apps/api/Dockerfile` and `apps/web/Dockerfile`) that build `packages/shared`, generate the Prisma client, and run non-root production containers.
  - Add a separate `docker-compose.prod.yml` (keeping `docker-compose.yml` strictly for local PostgreSQL 17 development) wiring `postgres`, `api`, and `web` with healthchecks and updating `.env.example` with all required runtime environment variables.
- **Out of Scope:**
  - Cloud provider deployment manifests (Kubernetes, Terraform, Railway/Render/Vercel configs).
  - Reverse-proxy TLS termination / Nginx / Caddy setup.
  - Application metrics, distributed tracing, or external log aggregation.
- **Acceptance Criteria:**
  - [ ] `GET /api/health` is publicly accessible (bypasses `JwtAuthGuard`), runs a live PostgreSQL `SELECT 1` check, and returns `200 { status: "ok", db: "up" }` when healthy or `503 { status: "degraded", db: "down" }` when degraded.
  - [ ] Root `pnpm build` succeeds cleanly across `packages/shared`, `apps/api`, and `apps/web` with zero TypeScript or bundler errors.
  - [ ] Multi-stage Dockerfiles (`apps/api/Dockerfile`, `apps/web/Dockerfile`) build cleanly on Node 24 LTS and run as non-root users with working healthchecks.
  - [ ] `docker-compose.prod.yml` boots `postgres` (PostgreSQL 17), `api`, and `web` cleanly without altering local dev `docker-compose.yml`, with `web` proxying `/api/*` to `api`.
  - [ ] `.env.example` documents all required runtime environment variables (including `API_BASE_URL`, `CORS_ORIGIN`, `COOKIE_SECURE`).
  - [ ] Lint, typecheck, and Vitest tests pass across affected workspaces.

## Why

All MVP business features (`TASK-001`–`TASK-014`) are complete, but `apps/api` currently has no readiness probe for container orchestration or E2E startup checks, and `docker-compose.yml` only provisions local PostgreSQL 17. Adding a live DB-backed `/api/health` endpoint, verifying `pnpm build`, and packaging `api` and `web` in `docker-compose.prod.yml` ensures the monorepo builds and runs reliably outside dev mode.

## How

1. Create `apps/api/src/common/health/health.controller.ts`, `health.module.ts`, `index.ts`, and `health.controller.spec.ts` using `@Public()` and `PrismaService.$queryRaw\`SELECT 1\`` to return `200 { status: "ok", db: "up" }` or `503 { status: "degraded", db: "down" }`; wire `HealthModule` into `AppModule`.
2. Add `apps/api/test/health.e2e-spec.ts` verifying `GET /api/health` works without an auth cookie against PostgreSQL 17.
3. Audit `pnpm build` across `packages/shared`, `apps/api`, and `apps/web`; configure `output: 'standalone'` in `apps/web/next.config.ts` and verify `/api/*` rewrites with `API_BASE_URL`.
4. Create `.dockerignore`, `apps/api/Dockerfile`, and `apps/web/Dockerfile` using multi-stage `node:24-alpine` + `pnpm` builds running as a non-root user.
5. Create `docker-compose.prod.yml` wiring `postgres` (`postgres:17-alpine`), `api` (with healthcheck hitting `GET /api/health`), and `web` (depending on healthy `api`), and update `.env.example`.

### Verification

- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- Build and boot the production stack via `docker compose -f docker-compose.prod.yml up --build` and verify `GET /api/health` and `/` respond cleanly.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** Updated: added `apps/api/src/common/health/`, `docker-compose.prod.yml`, and `Dockerfile` notes to the repository structure.
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** Updated: added Section 3.5 documenting public `GET /api/health` (`200 { status: "ok", db: "up" }` / `503 { status: "degraded", db: "down" }`).
- **`Engineering/design-system/`:** No change
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
