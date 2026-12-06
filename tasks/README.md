# Mini Library — Tasks

This directory contains planned implementation tasks for the **Mini Library** system. Each task focuses on **one problem** and follows the exact structure defined in [`_template.md`](./_template.md).

## Numbering & Naming Convention

- Every task is prefixed with a zero-padded sequential ID: `TASK-001`, `TASK-002`, `TASK-003`, ... (using `TASK-XXX` to avoid colliding with `TDRs/TXXX`).
- File naming format: `TASK-<NNN>-<short-kebab-title>.md`
- IDs are never reused. If a task is replaced, mark it **Superseded** and link the replacement task.

## Status Lifecycle

- **Draft** — Initial task plan; may still have open questions.
- **Ready** — All open questions are resolved and the task is ready for implementation.
- **In Progress** — Actively being implemented.
- **Done** — Implemented and verified.
- **Superseded** — Replaced by a newer task or split into smaller tasks.

## Task Index

| ID | Title | Status | One-Line Description | File |
| :--- | :--- | :--- | :--- | :--- |
| TASK-001 | Initialize pnpm Monorepo, ESM Tooling & Docker PostgreSQL | Done | Scaffold root pnpm workspace, Node 24 LTS native ESM/lint/format configs, and local PostgreSQL 17 Docker Compose. | [TASK-001-init-monorepo-and-docker-postgres.md](./TASK-001-init-monorepo-and-docker-postgres.md) |
| TASK-002 | Create `packages/shared` Zod v4 Schemas, Types & Error Codes | Done | Build the runtime-agnostic pre-compiled ESM shared package with Zod v4 schemas, constants, pagination, and machine-readable error codes. | [TASK-002-create-shared-schemas-and-error-codes.md](./TASK-002-create-shared-schemas-and-error-codes.md) |
| TASK-003 | Define Prisma Schema, SQL Integrity Constraints & Seed Script | Done | Create the PostgreSQL 17 Prisma schema, initial migration with CHECK/partial-unique constraints, and idempotent Librarian/catalog seed script. | [TASK-003-define-prisma-schema-migrations-and-seed.md](./TASK-003-define-prisma-schema-migrations-and-seed.md) |
| TASK-004 | Bootstrap `apps/api` NestJS 12 Core Infrastructure | Done | Set up NestJS 12 native ESM bootstrap with Zod config, PrismaService, Standard Schema pipe, unified error filter, Cairo time helpers, and JWT/role guards. | [TASK-004-bootstrap-api-core-infrastructure.md](./TASK-004-bootstrap-api-core-infrastructure.md) |
| TASK-005 | Implement Backend `auth` Module (`register`, `login`, `logout`, `me`) | Done | Implement Member registration, Member/Librarian login, logout, and `/api/auth/me` slices with argon2id and `HttpOnly` JWT cookies. | [TASK-005-implement-backend-auth-module.md](./TASK-005-implement-backend-auth-module.md) |
| TASK-006 | Implement Backend `catalog` Module (`books`, `categories`, `CatalogFacade`) | Done | Implement public catalog search/filter, distinct categories, book details slices, and transactional `CatalogFacade` in `apps/api`. | [TASK-006-implement-backend-catalog-module.md](./TASK-006-implement-backend-catalog-module.md) |
| TASK-007 | Implement Backend `fines` Module (`domain`, `list`, `pay-fine`, `FinesFacade`) | Done | Implement pure overdue fine calculation, Member/Librarian fine listing, atomic Librarian fine settlement, and `FinesFacade` in `apps/api`. | [TASK-007-implement-backend-fines-module.md](./TASK-007-implement-backend-fines-module.md) |
| TASK-008 | Implement Backend `loans` Module (`borrow`, `return`, `list-my`, `list-all`) | Done | Implement atomic Member borrowing, Librarian-only returns with fine finalization, overdue domain rules, and Member/Librarian loan listings in `apps/api`. | [TASK-008-implement-backend-loans-module.md](./TASK-008-implement-backend-loans-module.md) |
| TASK-009 | Bootstrap `apps/web` Next.js 16 Shell, Design System, i18n/RTL & API Client | Done | Scaffold `apps/web` with `/api/*` rewrites, Tailwind v4 dual-theme tokens, `next-intl` EN/AR RTL, motion presets, `shadcn/ui` primitives, and typed `apiFetch`. | [TASK-009-bootstrap-web-shell-design-system-and-i18n.md](./TASK-009-bootstrap-web-shell-design-system-and-i18n.md) |
| TASK-010 | Implement Frontend `auth` Feature & App Navigation Shell (`/login`, `/register`, `RoleGate`) | Done | Implement Member registration, login/logout hooks, `RoleGate` UX guard, and the role-aware responsive header with theme/language toggles in `apps/web`. | [TASK-010-implement-frontend-auth-and-navigation-shell.md](./TASK-010-implement-frontend-auth-and-navigation-shell.md) |
| TASK-011 | Implement Frontend `catalog` Feature & Public Book Browsing (`/`, Search, Filters & Details) | Done | Implement the hybrid-rendered public catalog page with title/author search, category and availability filters, pagination, and book details dialog in `apps/web`. | [TASK-011-implement-frontend-catalog-and-book-browsing.md](./TASK-011-implement-frontend-catalog-and-book-browsing.md) |
| TASK-012 | Implement Frontend Member Borrowing & My Loans (`BorrowButton` & `/my-loans`) | Done | Implement Member instant borrowing (`BorrowButton` + Confirm Borrow dialog) wired into the catalog and the `/my-loans` dashboard with KPI cards and overdue tracking. | [TASK-012-implement-frontend-member-borrowing-and-my-loans.md](./TASK-012-implement-frontend-member-borrowing-and-my-loans.md) |
| TASK-013 | Implement Frontend Member Fines (`/my-fines`) | Done | Implement the Member `/my-fines` page with EGP KPI summary cards, unpaid borrowing-block banner, status filtering, and Cairo-formatted fine history. | [TASK-013-implement-frontend-member-fines.md](./TASK-013-implement-frontend-member-fines.md) |
| TASK-014 | Implement Frontend Librarian Workspace (`/librarian/loans` & `/librarian/fines`) | Done | Implement the Librarian-only returns table and fine settlement table with search/filters, confirmation dialogs, and cross-feature cache invalidation. | [TASK-014-implement-frontend-librarian-workspace.md](./TASK-014-implement-frontend-librarian-workspace.md) |
| TASK-015 | Add API Health Check Endpoint & Production Docker Packaging | Done | Add public `GET /api/health`, verify full-monorepo `pnpm build`, and create production Dockerfiles and Compose orchestration for `api` and `web`. | [TASK-015-add-health-check-and-production-docker-packaging.md](./TASK-015-add-health-check-and-production-docker-packaging.md) |
| TASK-016 | Add Full-Stack Browser E2E Test Suite (Playwright) | Done | Add a Playwright browser E2E suite exercising `apps/web` + `apps/api` + PostgreSQL across Guest, Member, Librarian, i18n/RTL, and Dual-Theme flows. | [TASK-016-add-fullstack-playwright-e2e-suite.md](./TASK-016-add-fullstack-playwright-e2e-suite.md) |
| TASK-017 | Add GitHub Actions CI Pipeline & Root Developer Documentation (`README.md`) | Done | Add `.github/workflows/ci.yml` for automated lint/typecheck/test/build gates on Node 24 + PostgreSQL 17 and write a root `README.md` runbook. | [TASK-017-add-ci-pipeline-and-root-readme.md](./TASK-017-add-ci-pipeline-and-root-readme.md) |
| TASK-018 | Configure Cloud Deployment (Vercel + Render Free + Neon PostgreSQL 17) | Ready | Add `render.yaml`, `apps/web/vercel.json`, proxy/port hardening, and a Vercel + Render + Neon cloud deployment runbook in `README.md`. | [TASK-018-configure-cloud-deployment-vercel-render-neon.md](./TASK-018-configure-cloud-deployment-vercel-render-neon.md) |

## Adding a New Task

1. Check the **Task Index** above for any similar task that was already planned or solved.
2. Pick the next available ID (currently `TASK-019`).
3. Copy [`_template.md`](./_template.md) to `TASK-<NNN>-<short-kebab-title>.md` and fill out all sections in order (**Metadata**, **What**, **Why**, **How**, **Impacted Docs/Contracts**, **Open Questions**).
4. Add a single row with a one-line description to the **Task Index** table above.
