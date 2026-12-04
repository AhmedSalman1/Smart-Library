# TASK-004: Bootstrap `apps/api` NestJS 12 Core Infrastructure

## Metadata

- **ID:** `TASK-004`
- **Status:** Ready
- **Area:** Backend
- **Related PRDs:** P001, P003, P004, P005
- **Related TDRs:** T001, T003, T004, T005, T007
- **Dependencies:** TASK-002, TASK-003

## What

- **Problem / Goal:** Bootstrap the standalone NestJS 12 native-ESM REST API in `apps/api` with its cross-cutting `src/common/` infrastructure (typed config, Prisma gateway, Standard Schema validation pipe, unified error envelope filter, `Africa/Cairo` timezone helpers, and JWT cookie/role auth guards) and Vitest test harness.
- **Scope (In):**
  - NestJS 12 core dependencies, `cookie-parser`, `@nestjs/jwt` (or ESM-compatible JWT library), `date-fns`, `@date-fns/tz`, `@mini-library/shared` (`workspace:*`), and `vitest` configuration (`apps/api/vitest.config.ts`).
  - `src/main.ts` and `src/app.module.ts`: global `/api` prefix, cookie parser middleware, CORS configuration, global Standard Schema validation pipe, and global unified error filter.
  - `src/common/config/`: Zod v4 validated environment configuration (`PORT`, `DATABASE_URL`, `JWT_SECRET`, `COOKIE_SECURE`, `CORS_ORIGIN`, `NODE_ENV`).
  - `src/common/prisma/`: `PrismaModule` and `PrismaService` wrapping the generated Prisma Client with lifecycle connect/disconnect hooks.
  - `src/common/errors/`: Typed `DomainException(code, status, params?)` and global HTTP exception filter emitting `{ error: { code, params?, fieldErrors? } }` per `Engineering/api-contracts.md` Section 4 (mapping unexpected errors to `500 INTERNAL_SERVER_ERROR` without leaking stack traces or hardcoded English prose).
  - `src/common/validation/`: NestJS 12 Standard Schema validation pipe backed by `@mini-library/shared` Zod v4 schemas, transforming validation issues into `400` `{ error: { code: "VALIDATION_ERROR", fieldErrors } }`.
  - `src/common/time/`: Pure `Africa/Cairo` timezone helpers using `date-fns` + `@date-fns/tz` (computing 14th-calendar-day `23:59:59.999 Africa/Cairo` in UTC, overdue check, and DST-safe late calendar days count).
  - `src/common/auth/`: `JwtAuthGuard` (verifying `ml_access_token` `HttpOnly` cookie and emitting `UNAUTHENTICATED` / `TOKEN_EXPIRED`), `RolesGuard` (emitting `403 FORBIDDEN_ROLE` with `{ requiredRole }`), and `@Public()`, `@Roles()`, `@CurrentUser()` decorators.
  - Vitest unit tests for `common/time/` (including Egypt DST transitions), `common/errors/`, `common/validation/`, and `common/auth/` guards.
- **Out of Scope:**
  - Domain modules (`auth`, `catalog`, `loans`, `fines`) and their endpoints (starting in `TASK-005`).
- **Acceptance Criteria:**
  - [ ] `apps/api` boots cleanly as a native ESM NestJS 12 app with global `/api` prefix and cookie parser enabled.
  - [ ] Invalid environment variables fail fast on boot via Zod v4 config validation.
  - [ ] `PrismaService` connects to PostgreSQL 17 and disconnects cleanly on shutdown.
  - [ ] Standard Schema validation pipe rejects invalid payloads with HTTP `400` and `{ error: { code: "VALIDATION_ERROR", fieldErrors } }` using machine-readable `VALIDATION_*` codes.
  - [ ] Global exception filter formats `DomainException`, auth/role guard errors (`UNAUTHENTICATED`, `TOKEN_EXPIRED`, `FORBIDDEN_ROLE`), and unexpected errors (`INTERNAL_SERVER_ERROR`) into the exact `Engineering/api-contracts.md` envelope.
  - [ ] `common/time/` helpers pass Vitest unit tests for `Africa/Cairo` `23:59` due dates and late-day counts across both standard time and Egypt DST transitions.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/api` all pass.

## Why

[Engineering/architecture.md](../Engineering/architecture.md) Section 2 requires all four domain modules (`auth`, `catalog`, `loans`, `fines`) to depend strictly on `src/common/` for Prisma access, Standard Schema validation, locale-agnostic error envelopes, Cairo timezone math, and JWT cookie/role enforcement. Building `src/common/` first keeps every subsequent domain task focused purely on business slices.

## How

1. Add NestJS 12 (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`), `cookie-parser`, `date-fns`, `@date-fns/tz`, `@mini-library/shared: workspace:*`, and Vitest dependencies to `apps/api/package.json`; configure `apps/api/vitest.config.ts`.
2. Implement `src/common/config/` with Zod v4 env parsing and a typed NestJS config provider.
3. Implement `src/common/prisma/prisma.service.ts` and `prisma.module.ts` as a global module.
4. Implement `src/common/errors/` (`DomainException` + `HttpErrorFilter`) matching the exact `{ error: { code, params?, fieldErrors? } }` schema from `@mini-library/shared`.
5. Implement `src/common/validation/` configuring NestJS 12's Standard Schema pipe to emit `400 VALIDATION_ERROR` with per-field `VALIDATION_*` codes and optional `params`.
6. Implement `src/common/time/` pure functions using `date-fns` + `@date-fns/tz` (`TZDate` / `Africa/Cairo`) for `calculateDueAt(borrowedAtUtc)`, `isLoanOverdue(dueAtUtc, nowUtc)`, and `calculateLateDays(dueAtUtc, referenceUtc)`.
7. Implement `src/common/auth/` decorators (`@Public`, `@Roles`, `@CurrentUser`) and guards (`JwtAuthGuard`, `RolesGuard`) verifying the `ml_access_token` cookie (`HS256`, `{ sub, role }`).
8. Wire `src/app.module.ts` and `src/main.ts` and write Vitest unit tests for time calculations (including Egypt DST spring-forward/fall-back dates), error filter formatting, validation pipe mapping, and auth/role guards.

### Verification

- Run `pnpm --filter @mini-library/api lint`.
- Run `pnpm --filter @mini-library/api typecheck`.
- Run `pnpm --filter @mini-library/api test`.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
