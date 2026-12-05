# TASK-017: Add GitHub Actions CI Pipeline & Root Developer Documentation (`README.md`)

## Metadata

- **ID:** `TASK-017`
- **Status:** Ready
- **Area:** Infra
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T002, T003, T004, T005, T006, T007
- **Dependencies:** TASK-015, TASK-016

## What

- **Problem / Goal:** Add a fast GitHub Actions CI workflow enforcing formatting, linting, typechecking, unit/integration tests (with PostgreSQL 17), and production builds on `push` and `pull_request` to `main`—with a separate manual (`workflow_dispatch`) Playwright E2E job—and create a comprehensive root `README.md` developer runbook.
- **Scope (In):**
  - Add `.github/workflows/ci.yml`:
    - Triggers: `push` and `pull_request` targeting `main` only, plus `workflow_dispatch`.
    - Primary `ci` job (runs on `push` / `pull_request` to `main` and `workflow_dispatch`) using Node 24 LTS (`.nvmrc`), `pnpm` caching, and a `postgres:17-alpine` service container:
      - `pnpm format:check`
      - `pnpm lint`
      - `pnpm --filter @mini-library/shared build`
      - Prisma client generation + `prisma migrate deploy` against the CI PostgreSQL 17 service (`DATABASE_URL` and `TEST_DATABASE_URL`)
      - `pnpm typecheck`
      - `pnpm test` (`packages/shared`, `apps/api` unit + PostgreSQL E2E, `apps/web` unit)
      - `pnpm build` (full monorepo production build)
    - Separate `e2e` job gated with `if: github.event_name == 'workflow_dispatch'` that installs Chromium (`pnpm exec playwright install --with-deps chromium`), migrates `TEST_DATABASE_URL`, builds workspaces, and runs `pnpm test:e2e`.
  - Create root `README.md` covering:
    - Project overview and links to `PRDs/`, `TDRs/`, `Engineering/`, and `tasks/`.
    - Prerequisites (Node 24 LTS via `.nvmrc`, `pnpm`, Docker).
    - Local setup steps (`.env` from `.env.example`, `docker compose up -d`, `pnpm install`, `packages/shared` build, Prisma migrate & seed, seeded Librarian credentials, `pnpm dev`).
    - Workspace scripts (`dev`, `lint`, `format`, `format:check`, `typecheck`, `test`, `test:e2e`, `build`) and production Docker usage (`docker-compose.prod.yml` from `TASK-015`).
- **Out of Scope:**
  - Automated CD / cloud deployment pipelines or release tagging.
  - Branch protection rule configuration in GitHub repository settings (manual repo admin setting).
- **Acceptance Criteria:**
  - [ ] `.github/workflows/ci.yml` triggers on `push` and `pull_request` to `main` only (plus `workflow_dispatch`), runs the fast CI job with Node 24 LTS + `pnpm` + PostgreSQL 17, and runs the Playwright E2E job strictly on `workflow_dispatch`.
  - [ ] Root `README.md` accurately documents every setup step, environment variable, seeded Librarian account, local/production Docker command, and workspace script verified against actual repo files.
  - [ ] All local quality gates (`pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`) pass.

## Why

Without CI, formatting, typecheck, SQL constraint/API E2E regressions, or broken production builds can slip into `main`. Keeping Playwright E2E on `workflow_dispatch` keeps PR feedback fast while preserving on-demand full-stack browser verification. Adding a root `README.md` makes local onboarding and production container execution self-contained.

## How

1. Create `.github/workflows/ci.yml` with `push`/`pull_request` on `branches: [main]` and `workflow_dispatch`, setting up Node 24 from `.nvmrc`, `pnpm/action-setup`, and a `postgres:17-alpine` service container with healthcheck and test DB creation.
2. Add the fast `ci` job steps (`format:check`, `lint`, `@mini-library/shared` build, Prisma generate + migrate deploy, `typecheck`, `test`, `build`).
3. Add the `e2e` job (`if: github.event_name == 'workflow_dispatch'`) with PostgreSQL 17 service, Chromium installation, and `pnpm test:e2e` (uploading Playwright HTML report artifact on failure).
4. Author root `README.md` grounded strictly in verified scripts from `package.json`, `apps/api/package.json`, `apps/web/package.json`, `.env.example`, `docker-compose.yml`, `docker-compose.prod.yml`, and `playwright.config.ts`.

### Verification

- Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` locally.
- Verify `.github/workflows/ci.yml` YAML structure and confirm every command documented in `README.md` matches actual workspace scripts.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** Updated: added `.github/workflows/ci.yml` and root `README.md` to Top-Level Repository Structure.
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** No change
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
