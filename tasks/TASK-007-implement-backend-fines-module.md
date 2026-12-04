# TASK-007: Implement Backend `fines` Module (`domain`, `list`, `pay-fine`, `FinesFacade`)

## Metadata

- **ID:** `TASK-007`
- **Status:** Ready
- **Area:** Backend
- **Related PRDs:** P005
- **Related TDRs:** T003, T004, T005, T007
- **Dependencies:** TASK-004, TASK-005

## What

- **Problem / Goal:** Implement the `fines` domain module in `apps/api` using Vertical Slice Architecture to expose Member fine listing with unpaid totals, Librarian fine listing with search/filtering, atomic Librarian-only fine settlement (`UNPAID -> PAID`), pure fine calculation rules, and an exported `FinesFacade` for `loans`.
- **Scope (In):**
  - `apps/api/src/modules/fines/domain/`:
    - Pure fine calculation helper(s) using `FINE_PER_DAY_EGP` (`5`) from `@mini-library/shared/common`: `calculateFineAmountEgp(lateDays)` returning `0` for `lateDays <= 0` and `lateDays * 5` with no grace period and no cap (P005).
  - `apps/api/src/modules/fines/fines.facade.ts`:
    - Controlled cross-module API accepting an optional `Prisma.TransactionClient` (`tx`) so `loans` can query eligibility and record finalized fines atomically while `fines` retains exclusive write ownership of `fines`:
      - `hasUnpaidFines(memberId, tx?)`: fast indexed check on `fines (member_id, status = 'UNPAID')`.
      - `recordFine({ loanId, memberId, lateDays }, tx)`: validates `lateDays >= 1`, computes `amountEgp = calculateFineAmountEgp(lateDays)`, creates the `UNPAID` fine row inside `tx`, and returns the mapped `MemberFineResponse` (including `book` summary).
  - `apps/api/src/modules/fines/slices/`:
    - `list-my-fines/` (`GET /api/fines/me`, `@Roles('MEMBER')`): validates query via `MemberFinesQuerySchema` (`status?`, `page`, `limit` defaulting to `20`), returns `200` `MemberFinesListResponse` with paginated `MemberFineResponse[]` (including `book` summary) and `summary: { unpaidCount, totalUnpaidEgp }` aggregated across all of the Member's `UNPAID` fines.
    - `list-all-fines/` (`GET /api/fines`, `@Roles('LIBRARIAN')`): validates query via `LibrarianFinesQuerySchema` (`status?`, `q?`, `page`, `limit` defaulting to `20`), supports case-insensitive `q` search across member `fullName`/`email` and book `title`/`author`, and returns `200` `LibrarianFinesListResponse` (including `member`, `loan`, and `book` summaries).
    - `pay-fine/` (`POST /api/fines/:id/pay`, `@Roles('LIBRARIAN')`): validates `:id` via `FineIdParamSchema`, performs an atomic conditional update `WHERE id = $fineId AND status = 'UNPAID'` setting `status = 'PAID'`, `paidAt = nowUtc`, `paidByLibrarianId = librarianId`, distinguishes `404 FINE_NOT_FOUND` vs. `409 FINE_ALREADY_PAID` when `0` rows are updated, and returns `200` `PayFineResponse` (`{ fine }`).
  - Thin `fines.controller.ts` and `fines.module.ts` exporting `FinesFacade` and wired into `AppModule`.
  - Colocated Vitest unit tests (`*.spec.ts`) for `domain/`, `FinesFacade`, and all three slices, plus Vitest integration tests (`apps/api/test/fines.e2e-spec.ts`) against PostgreSQL test DB.
- **Out of Scope:**
  - Online payment gateway integration, fine waivers, or manual discounts (out of scope per P005).
  - Loan return flow that triggers fine creation (handled in `TASK-008`).
  - Frontend fines pages and TanStack Query hooks (separate frontend task).
- **Acceptance Criteria:**
  - [ ] Pure `domain/` calculation enforces `lateDays * 5 EGP` with no grace period and no cap, tested directly with Vitest.
  - [ ] `GET /api/fines/me` enforces `MEMBER` role (`403 FORBIDDEN_ROLE` for `LIBRARIAN`, `401 UNAUTHENTICATED` for guests), filters by optional `status`, paginates properly, and returns accurate `summary: { unpaidCount, totalUnpaidEgp }`.
  - [ ] `GET /api/fines` enforces `LIBRARIAN` role (`403 FORBIDDEN_ROLE` for `MEMBER`), supports `status` and `q` filters, and returns paginated `LibrarianFineResponse[]` with `member`, `loan`, and `book` summaries.
  - [ ] `POST /api/fines/:id/pay` enforces `LIBRARIAN` role, atomically transitions `UNPAID -> PAID` with `paidAt` and `paidByLibrarianId`, returns `200 { fine }` matching `PayFineResponseSchema`, returns `404 FINE_NOT_FOUND` for unknown IDs, and returns `409 FINE_ALREADY_PAID` on double-settlement.
  - [ ] `FinesFacade` is exported from `FinesModule` with `hasUnpaidFines(memberId, tx?)` and `recordFine({ loanId, memberId, lateDays }, tx)`.
  - [ ] `fines` depends only on `common` and `@mini-library/shared` (no imports from `auth`, `catalog`, or `loans`).
  - [ ] Lint, typecheck, and all Vitest unit + integration tests for `apps/api` pass.

## Why

[P005](../PRDs/P005-overdue-fines.md) establishes the `5 EGP × late_days` fine policy, Member visibility, and Librarian-only settlement that unblocks borrowing. Per [Architecture](../Engineering/architecture.md), `loans` depends on `FinesFacade` for unpaid-fine eligibility checks during borrowing and atomic fine creation during returns, so `fines` must be implemented before `loans`.

## How

1. Create `apps/api/src/modules/fines/domain/fine-calculator.ts` with pure `calculateFineAmountEgp(lateDays: number): number` using `FINE_PER_DAY_EGP` and colocated `fine-calculator.spec.ts`.
2. Create `apps/api/src/modules/fines/fines.facade.ts` implementing `hasUnpaidFines(memberId, tx?)` (`findFirst` selecting `id` on `{ memberId, status: 'UNPAID' }`) and `recordFine({ loanId, memberId, lateDays }, tx)` (`create` with `status: 'UNPAID'`, `amountEgp: calculateFineAmountEgp(lateDays)`, including `loan.book` for response mapping).
3. Implement the three vertical slices under `apps/api/src/modules/fines/slices/`:
   - `list-my-fines/list-my-fines.use-case.ts` (paginated query scoped to `memberId` + `aggregate`/`count` for `unpaidCount` and `totalUnpaidEgp`).
   - `list-all-fines/list-all-fines.use-case.ts` (paginated query with optional `status` and case-insensitive `q` filter on `member` and `loan.book`, returning `member`, `loan`, and `book` summaries).
   - `pay-fine/pay-fine.use-case.ts` (atomic `updateMany` with `{ id: fineId, status: 'UNPAID' }`; when `count === 0`, look up by `id` to throw `404 FINE_NOT_FOUND` vs. `409 FINE_ALREADY_PAID`; when `count === 1`, load and return the updated `LibrarianFineResponse`).
4. Create thin `apps/api/src/modules/fines/fines.controller.ts` at `@Controller('fines')` with `@Roles('MEMBER')` on `GET me` and `@Roles('LIBRARIAN')` on `GET ''` and `POST ':id/pay'`, using `@Query({ schema: ... })` and `@Param({ schema: FineIdParamSchema })`.
5. Create `apps/api/src/modules/fines/fines.module.ts` exporting `FinesFacade`, and register `FinesModule` in `apps/api/src/app.module.ts`.
6. Write colocated Vitest unit tests (`*.spec.ts`) for domain rules, `FinesFacade`, and all slices, plus `apps/api/test/fines.e2e-spec.ts` verifying role guards (`401`/`403`), Member fine listing & summary, Librarian fine listing & `q`/`status` filters, atomic settlement (`200`), `404 FINE_NOT_FOUND`, and `409 FINE_ALREADY_PAID`.

### Verification

- Run `pnpm --filter @mini-library/api lint`.
- Run `pnpm --filter @mini-library/api typecheck`.
- Run `pnpm --filter @mini-library/api test` (unit + fines integration tests against PostgreSQL test DB).

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
