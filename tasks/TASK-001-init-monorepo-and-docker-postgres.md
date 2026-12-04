# TASK-001: Initialize pnpm Monorepo, ESM Tooling & Docker PostgreSQL

## Metadata

- **ID:** `TASK-001`
- **Status:** Ready
- **Area:** Infra
- **Related PRDs:** None
- **Related TDRs:** T001, T004
- **Dependencies:** None

## What

- **Problem / Goal:** Establish the root `pnpm` monorepo workspace, pinned Node.js 24 LTS native ESM TypeScript/lint/format baseline, and local PostgreSQL 17 Docker provisioning so all downstream packages and apps build on a consistent foundation.
- **Scope (In):**
  - Root `.nvmrc` pinning Node.js 24 LTS.
  - Root `package.json` with `"type": "module"`, Node 24 LTS `engines`, `pnpm` package manager baseline, and workspace orchestration scripts (`lint`, `format:check`, `typecheck`, `test`, `build`) using `pnpm -r` / `--filter`.
  - Root `pnpm-workspace.yaml` declaring `apps/*` and `packages/*`.
  - Root `tsconfig.base.json` with strict native ESM TypeScript compiler settings.
  - Shared root ESLint + Prettier configuration compatible with native ESM, TypeScript, NestJS 12, and Next.js 16.
  - Root `docker-compose.yml` running a pinned PostgreSQL 17 container for local development and integration testing, plus `.env.example` and `.gitignore`.
- **Out of Scope:**
  - Turborepo or Nx task caching (explicitly deferred in T001).
  - Implementing `packages/shared`, `apps/api`, or `apps/web` application code.
  - Prisma schema or migrations (covered in `TASK-003`).
- **Acceptance Criteria:**
  - [ ] `.nvmrc` and root `package.json` `engines` pin Node.js 24 LTS.
  - [ ] `pnpm-workspace.yaml` includes `apps/*` and `packages/*`, and root `package.json` uses `"type": "module"` with `pnpm -r` scripts for `lint`, `typecheck`, `test`, and `build`.
  - [ ] `tsconfig.base.json`, ESLint, and Prettier root configs are in place and run cleanly with zero errors.
  - [ ] `docker-compose.yml` starts a pinned PostgreSQL 17 container (including a dedicated test database or clear local DB configuration) and passes health checks.
  - [ ] `.gitignore` excludes `node_modules`, `dist`, `.next`, `.env`, and generated artifacts.

## Why

All three workspaces (`packages/shared`, `apps/api`, `apps/web`) depend on a single `pnpm` workspace, native ESM module resolution, shared linting/formatting, and a reproducible PostgreSQL 17 database as decided in [T001](../TDRs/T001-monorepo-pnpm-workspaces-and-esm.md), [T004](../TDRs/T004-database-postgresql-and-prisma.md), and [Engineering/architecture.md](../Engineering/architecture.md).

## How

1. Create `.nvmrc` (Node 24 LTS) and `.gitignore` covering Node, pnpm, TypeScript `dist/`, Next.js `.next/`, Prisma generated output, and local `.env*` files.
2. Create `pnpm-workspace.yaml` listing `apps/*` and `packages/*`.
3. Create root `package.json` with `"private": true`, `"type": "module"`, `"engines": { "node": ">=24 <25" }`, shared devDependencies (`typescript`, `eslint`, `prettier`, and required ESLint TypeScript/Prettier plugins), and root `pnpm -r` scripts (`lint`, `format:check`, `typecheck`, `test`, `build`).
4. Create `tsconfig.base.json` targeting modern ES/Node 24 with `"module": "NodeNext"` / `"moduleResolution": "NodeNext"` (strict mode enabled) for consistent native ESM across workspaces.
5. Configure root ESLint flat config (`eslint.config.mjs`) and Prettier config (`.prettierrc` + `.prettierignore`).
6. Create `docker-compose.yml` with a pinned `postgres:17` service, persistent volume, `pg_isready` health check, and `.env.example` documenting local database connection variables.

### Verification

- Run `pnpm install` from the repo root and confirm `pnpm-lock.yaml` is generated cleanly.
- Run root `pnpm lint` and `pnpm format:check` and confirm both pass.
- Validate `docker-compose.yml` (`docker compose config`) and verify PostgreSQL 17 starts and becomes healthy if Docker is available locally.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
