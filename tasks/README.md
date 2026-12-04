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
| TASK-001 | Initialize pnpm Monorepo, ESM Tooling & Docker PostgreSQL | Ready | Scaffold root pnpm workspace, Node 24 LTS native ESM/lint/format configs, and local PostgreSQL 17 Docker Compose. | [TASK-001-init-monorepo-and-docker-postgres.md](./TASK-001-init-monorepo-and-docker-postgres.md) |
| TASK-002 | Create `packages/shared` Zod v4 Schemas, Types & Error Codes | Ready | Build the runtime-agnostic pre-compiled ESM shared package with Zod v4 schemas, constants, pagination, and machine-readable error codes. | [TASK-002-create-shared-schemas-and-error-codes.md](./TASK-002-create-shared-schemas-and-error-codes.md) |
| TASK-003 | Define Prisma Schema, SQL Integrity Constraints & Seed Script | Ready | Create the PostgreSQL 17 Prisma schema, initial migration with CHECK/partial-unique constraints, and idempotent Librarian/catalog seed script. | [TASK-003-define-prisma-schema-migrations-and-seed.md](./TASK-003-define-prisma-schema-migrations-and-seed.md) |
| TASK-004 | Bootstrap `apps/api` NestJS 12 Core Infrastructure | Ready | Set up NestJS 12 native ESM bootstrap with Zod config, PrismaService, Standard Schema pipe, unified error filter, Cairo time helpers, and JWT/role guards. | [TASK-004-bootstrap-api-core-infrastructure.md](./TASK-004-bootstrap-api-core-infrastructure.md) |
| TASK-005 | Implement Backend `auth` Module (`register`, `login`, `logout`, `me`) | Ready | Implement Member registration, Member/Librarian login, logout, and `/api/auth/me` slices with argon2id and `HttpOnly` JWT cookies. | [TASK-005-implement-backend-auth-module.md](./TASK-005-implement-backend-auth-module.md) |

## Adding a New Task

1. Check the **Task Index** above for any similar task that was already planned or solved.
2. Pick the next available ID (currently `TASK-006`).
3. Copy [`_template.md`](./_template.md) to `TASK-<NNN>-<short-kebab-title>.md` and fill out all sections in order (**Metadata**, **What**, **Why**, **How**, **Impacted Docs/Contracts**, **Open Questions**).
4. Add a single row with a one-line description to the **Task Index** table above.
