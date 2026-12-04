# TASK-003: Define Prisma Schema, SQL Integrity Constraints & Seed Script

## Metadata

- **ID:** `TASK-003`
- **Status:** Ready
- **Area:** Database
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T003, T004
- **Dependencies:** TASK-001

## What

- **Problem / Goal:** Define the PostgreSQL 17 database schema, versioned initial Prisma migration (including PostgreSQL `CHECK` constraints, partial unique index, and query indexes), and idempotent seed script inside `apps/api/prisma/`.
- **Scope (In):**
  - Initialize `apps/api/package.json` (`"name": "@mini-library/api"`, `"type": "module"`) and `apps/api/tsconfig.json` with Prisma and `argon2` dependencies plus Prisma scripts (`prisma:generate`, `prisma:migrate`, `prisma:seed`).
  - `apps/api/prisma/schema.prisma` defining `User`, `Book`, `Loan`, and `Fine` models, `UserRole` (`MEMBER`, `LIBRARIAN`), `LoanStatus` (`ACTIVE`, `RETURNED`), and `FineStatus` (`UNPAID`, `PAID`) enums, native `@db.Uuid` primary keys with `@default(uuid(7))`, UTC `@db.Timestamptz` timestamps, foreign keys, and indexes per `Engineering/database.md`.
  - Initial SQL migration under `apps/api/prisma/migrations/` adding the PostgreSQL-enforced invariants from `Engineering/database.md` Section 3:
    - `books`: `CHECK (total_copies >= 0)` and `CHECK (available_copies >= 0 AND available_copies <= total_copies)`.
    - `loans`: Partial unique index `UNIQUE (member_id, book_id) WHERE status = 'ACTIVE'`.
    - `loans`: `CHECK ((status = 'ACTIVE' AND returned_at IS NULL AND returned_by_librarian_id IS NULL) OR (status = 'RETURNED' AND returned_at IS NOT NULL AND returned_by_librarian_id IS NOT NULL))`.
    - `fines`: `CHECK (late_days >= 1 AND amount_egp = late_days * 5)`.
    - `fines`: `CHECK ((status = 'UNPAID' AND paid_at IS NULL AND paid_by_librarian_id IS NULL) OR (status = 'PAID' AND paid_at IS NOT NULL AND paid_by_librarian_id IS NOT NULL))`.
    - Required indexes: `books(category)`, `books(available_copies)`, `books(title)`, `books(author)`, `loans(member_id, status)`, `loans(status, due_at)`, `fines(member_id, status)`.
  - Idempotent `apps/api/prisma/seed.ts` seeding initial `LIBRARIAN` account(s) (with `argon2id` password hash configured via env vars documented in `.env.example`) and a sample book catalog across multiple categories (P001, P002).
- **Out of Scope:**
  - NestJS application bootstrap, HTTP controllers, or use-case slices (covered in `TASK-004` and `TASK-005`).
  - Categories lookup table (explicitly kept as indexed `String` column per `Engineering/database.md` DQ2).
- **Acceptance Criteria:**
  - [ ] `apps/api/prisma/schema.prisma` matches every table, column, enum, UUIDv7 key, UTC `timestamptz` type, relation, and index in `Engineering/database.md`.
  - [ ] Initial Prisma migration applies cleanly against PostgreSQL 17 and enforces all `CHECK` constraints and the active-loan partial unique index at the database level.
  - [ ] `prisma generate` produces a working native-ESM Prisma Client inside `apps/api`.
  - [ ] `apps/api/prisma/seed.ts` runs idempotently (safe to execute multiple times) and creates the initial `LIBRARIAN` user (hashed with `argon2id`) and sample catalog books.
  - [ ] Lint, typecheck, and database constraint verification tests pass.

## Why

[T004](../TDRs/T004-database-postgresql-and-prisma.md) and [Engineering/database.md](../Engineering/database.md) encapsulate all persistence, schema invariants, and Librarian provisioning inside `apps/api/prisma/`. Generating the Prisma Client and verifying PostgreSQL constraints before building backend infrastructure ensures `PrismaService` and all domain slices have strongly typed, database-backed models from day one.

## How

1. Initialize `apps/api/package.json` (`@mini-library/api`, `"type": "module"`) and `apps/api/tsconfig.json` extending `../../tsconfig.base.json`, installing `prisma`, `@prisma/client`, and `argon2`.
2. Author `apps/api/prisma/schema.prisma` mapping `users`, `books`, `loans`, and `fines` tables with `@@map`, snake_case column `@map` names, `@db.Uuid` + `@default(uuid(7))`, `@db.Timestamptz`, and all required indexes.
3. Generate the initial migration (`--create-only`), append the PostgreSQL `CHECK` constraints and partial unique index SQL from `Engineering/database.md` Section 3, and apply it to the local PostgreSQL 17 container.
4. Implement `apps/api/prisma/seed.ts` using `argon2` (`argon2id`) for the seeded Librarian account (reading seed credentials from env vars with local `.env.example` defaults) and `upsert` for sample books so repeated runs are idempotent.
5. Add a Vitest test (or migration verification test against the PostgreSQL test DB) confirming the `CHECK` constraints and partial unique index reject invalid states (e.g., negative `available_copies`, duplicate `ACTIVE` loan for same `(member_id, book_id)`, invalid `amount_egp`).

### Verification

- Run `pnpm --filter @mini-library/api prisma:generate`.
- Run migrations and seed twice against PostgreSQL 17 to confirm clean application and idempotency.
- Run `pnpm --filter @mini-library/api lint`, `typecheck`, and `test`.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
