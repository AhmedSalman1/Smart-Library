# TASK-002: Create `packages/shared` Zod v4 Schemas, Types & Error Codes

## Metadata

- **ID:** `TASK-002`
- **Status:** Ready
- **Area:** Shared
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T005, T007
- **Dependencies:** TASK-001

## What

- **Problem / Goal:** Implement the runtime-agnostic `@mini-library/shared` workspace package as the single source of truth for Zod v4 validation schemas, inferred TypeScript types, domain constants, pagination envelopes, and machine-readable API/validation error codes shared by `apps/api` and `apps/web`.
- **Scope (In):**
  - `packages/shared/package.json` (`"name": "@mini-library/shared"`, `"type": "module"`, pre-compiled ESM `dist/` output, explicit `"exports"` map for `.`, `./common`, `./auth`, `./catalog`, `./loans`, `./fines`) and `packages/shared/tsconfig.json` extending `../../tsconfig.base.json`.
  - `src/common/`:
    - `constants.ts`: `MAX_CONCURRENT_LOANS = 3`, `LOAN_DURATION_DAYS = 14`, `FINE_PER_DAY_EGP = 5`, `CAIRO_TZ = 'Africa/Cairo'`.
    - `error.schema.ts`: Complete `ErrorCode` enum/schema matching `Engineering/api-contracts.md` Section 4 and standard error envelope `{ error: { code, params?, fieldErrors? } }`.
    - `pagination.schema.ts`: Shared pagination query (`page >= 1`, `limit 1..50`) and `{ items, meta: { page, limit, totalItems, totalPages } }` envelope helper/schema.
  - `src/auth/`: `UserRole` (`MEMBER | LIBRARIAN`), `RegisterMemberSchema`, `LoginSchema`, `UserResponseSchema`, and inferred types.
  - `src/catalog/`: `BookFilterQuerySchema` (`q?`, `category?`, `availableOnly?`, `page`, `limit` default `12`), `BookIdParamSchema`, `BookResponseSchema`, `BookDetailsResponseSchema`, `CategoriesResponseSchema`, and inferred types.
  - `src/loans/`: `LoanStatus` (`ACTIVE | RETURNED`), `BorrowBookSchema`, `LoanIdParamSchema`, `MemberLoansQuerySchema`, `LibrarianLoansQuerySchema` (`limit` default `20`), `MemberLoanResponseSchema`, `LibrarianLoanResponseSchema`, `ReturnBookResponseSchema`, and inferred types.
  - `src/fines/`: `FineStatus` (`UNPAID | PAID`), `FineIdParamSchema`, `MemberFinesQuerySchema`, `LibrarianFinesQuerySchema` (`limit` default `20`), `MemberFineResponseSchema`, `LibrarianFineResponseSchema`, `PayFineResponseSchema`, and inferred types.
  - All Zod v4 validation messages emit machine-readable `VALIDATION_*` codes (never hardcoded English UI prose).
  - Vitest unit tests covering valid/invalid payloads, defaults, and error codes across all domains.
- **Out of Scope:**
  - Any Node-only APIs, Prisma, NestJS, React, or Next.js imports inside `packages/shared`.
  - Backend controllers/pipes or frontend forms (covered in downstream tasks).
- **Acceptance Criteria:**
  - [ ] `packages/shared` depends only on `zod` (v4) at runtime and contains zero framework or Node-only imports.
  - [ ] Every endpoint request/response shape and every error code in `Engineering/api-contracts.md` has a matching Zod v4 schema and `z.infer` exported type.
  - [ ] All Zod validation failures emit machine-readable `VALIDATION_*` codes from `Engineering/api-contracts.md`.
  - [ ] `tsc` compiles `packages/shared` to `dist/*.js` + `dist/*.d.ts` with working root (`.`) and domain subpath (`./common`, `./auth`, `./catalog`, `./loans`, `./fines`) ESM exports.
  - [ ] Lint, typecheck, and Vitest unit tests for `packages/shared` all pass.

## Why

[T005](../TDRs/T005-shared-validation-and-types-zod.md), [T007](../TDRs/T007-i18n-and-rtl.md), [Engineering/architecture.md](../Engineering/architecture.md), and [Engineering/api-contracts.md](../Engineering/api-contracts.md) mandate a single runtime-agnostic Zod v4 contract package compiled to native ESM so `apps/api` (via NestJS 12 Standard Schema) and `apps/web` share exact validation, types, and locale-agnostic error codes without drift.

## How

1. Create `packages/shared/package.json` (`@mini-library/shared`, `"type": "module"`, `zod` v4 dependency, `vitest` devDependency, `build`/`typecheck`/`lint`/`test` scripts, and explicit `"exports"` map for `.`, `./common`, `./auth`, `./catalog`, `./loans`, `./fines`).
2. Create `packages/shared/tsconfig.json` extending `../../tsconfig.base.json` with `rootDir: "src"`, `outDir: "dist"`, and `declaration: true`.
3. Implement `src/common/constants.ts`, `src/common/error.schema.ts`, `src/common/pagination.schema.ts`, and `src/common/index.ts`.
4. Implement domain modules mirroring `Engineering/architecture.md` Section 4:
   - `src/auth/` (`auth.constants.ts`, `auth.schemas.ts`, `index.ts`)
   - `src/catalog/` (`catalog.schemas.ts`, `index.ts`)
   - `src/loans/` (`loans.constants.ts`, `loans.schemas.ts`, `index.ts`)
   - `src/fines/` (`fines.constants.ts`, `fines.schemas.ts`, `index.ts`)
5. Re-export all domains and common modules from `src/index.ts`.
6. Add Vitest unit tests verifying schema parsing, default pagination limits (`12` for catalog, `20` for loans/fines), UUID validation, password min length (`8`), and machine-readable `VALIDATION_*` codes.

### Verification

- Run `pnpm --filter @mini-library/shared lint`.
- Run `pnpm --filter @mini-library/shared typecheck`.
- Run `pnpm --filter @mini-library/shared test`.
- Verify `pnpm --filter @mini-library/shared build` (when needed for downstream consumers) emits `dist/*.js` and `dist/*.d.ts` matching `package.json` `"exports"`.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
