# TASK-008: Implement Backend `loans` Module (`borrow`, `return`, `list-my`, `list-all`)

## Metadata

- **ID:** `TASK-008`
- **Status:** Ready
- **Area:** Backend
- **Related PRDs:** P003, P004, P005
- **Related TDRs:** T003, T004, T005, T007
- **Dependencies:** TASK-005, TASK-006, TASK-007

## What

- **Problem / Goal:** Implement the `loans` domain module in `apps/api` using Vertical Slice Architecture to support atomic Member book borrowing (with concurrency-safe eligibility and inventory checks), atomic Librarian-only book returns (with copy restoration and overdue fine finalization), Member loan listing with summary metrics, and Librarian loan listing with overdue/search filters.
- **Scope (In):**
  - `apps/api/src/modules/loans/domain/`:
    - Pure loan domain helpers built on `common/time/cairo-time.ts` and `@mini-library/shared/common` (`LOAN_DURATION_DAYS=14`, `FINE_PER_DAY_EGP=5`):
      - `computeLoanDueDate(borrowedAtUtc)` -> `23:59:59.999 Africa/Cairo` on day 14 as UTC `Date`.
      - `evaluateLoanOverdueStatus({ status, dueAt }, nowUtc)` -> `{ isOverdue, liveLateDays, liveAccruedFineEgp }` (returns `{ isOverdue: false, liveLateDays: 0, liveAccruedFineEgp: 0 }` for `RETURNED` or on-time `ACTIVE` loans; dynamically computes live late days and `liveLateDays * 5` EGP for overdue `ACTIVE` loans).
  - `apps/api/src/modules/loans/slices/`:
    - `borrow-book/` (`POST /api/loans`, `@Roles('MEMBER')`): validates `{ bookId }` via `BorrowBookSchema` and executes inside a single `prisma.$transaction` per `Engineering/database.md` Section 4.1:
      1. Lock Member row (`SELECT id FROM users WHERE id = $memberId FOR UPDATE`) to serialize concurrent borrows by the same member.
      2. Check `FinesFacade.hasUnpaidFines(memberId, tx)` -> `409 UNPAID_FINES_BLOCKED`.
      3. Check any active overdue loan (`status = 'ACTIVE' AND dueAt < nowUtc`) -> `409 OVERDUE_LOANS_BLOCKED`.
      4. Check active loan count `>= 3` (`MAX_CONCURRENT_LOANS`) -> `409 LOAN_LIMIT_REACHED` with `params: { max: 3 }`.
      5. Check duplicate active loan for `(memberId, bookId)` -> `409 DUPLICATE_ACTIVE_LOAN` (also mapping Prisma `P2002` on the partial unique index as a safety net).
      6. Call `CatalogFacade.decrementAvailableCopies(bookId, tx)` -> `404 BOOK_NOT_FOUND` or `409 BOOK_OUT_OF_STOCK`.
      7. Insert `Loan` (`status: 'ACTIVE'`, `borrowedAt: nowUtc`, `dueAt: computeLoanDueDate(nowUtc)`).
      8. Return `201` `BorrowBookResponse` (`{ loan }`).
    - `return-book/` (`POST /api/loans/:id/return`, `@Roles('LIBRARIAN')`): validates `:id` via `LoanIdParamSchema` and executes inside a single `prisma.$transaction` per `Engineering/database.md` Section 4.2:
      1. Lock Loan row (`SELECT id, status, book_id, member_id, due_at FROM loans WHERE id = $loanId FOR UPDATE`).
      2. Throw `404 LOAN_NOT_FOUND` if missing, or `409 LOAN_ALREADY_RETURNED` if `status !== 'ACTIVE'`.
      3. Update loan to `status: 'RETURNED'`, `returnedAt: nowUtc`, `returnedByLibrarianId: librarianId`.
      4. Call `CatalogFacade.incrementAvailableCopies(loan.bookId, tx)`.
      5. Compute `lateDays = calculateLateDays(loan.dueAt, nowUtc)`. If `lateDays >= 1`, call `FinesFacade.recordFine({ loanId, memberId, lateDays }, tx)`.
      6. Return `200` `ReturnBookResponse` (`{ loan, fine }`).
    - `list-my-loans/` (`GET /api/loans/me`, `@Roles('MEMBER')`): validates query via `MemberLoansQuerySchema` (`status?`, `page`, `limit` defaulting to `20`), computes dynamic overdue fields per loan, and returns `200` `MemberLoansListResponse` with `summary: { activeCount, maxConcurrentLoans: 3, overdueCount }`.
    - `list-all-loans/` (`GET /api/loans`, `@Roles('LIBRARIAN')`): validates query via `LibrarianLoansQuerySchema` (`status?`, `overdueOnly?`, `q?`, `page`, `limit` defaulting to `20`), supports `overdueOnly` (`status = 'ACTIVE' AND dueAt < nowUtc`) and case-insensitive `q` across member `fullName`/`email` and book `title`/`author`, and returns `200` `LibrarianLoansListResponse` (including `member`, `book`, and optional `fine` summaries).
  - Thin `loans.controller.ts` and `loans.module.ts` importing `CatalogModule` and `FinesModule`, wired into `AppModule`.
  - Colocated Vitest unit tests (`*.spec.ts`) for `domain/` and all four slices, plus Vitest integration/concurrency tests (`apps/api/test/loans.e2e-spec.ts`) against PostgreSQL test DB.
- **Out of Scope:**
  - Loan renewals / extensions, lost or damaged book workflows, or automated due-date reminders (out of scope per P004).
  - Waitlists or pickup reservations (out of scope per P003).
  - Frontend borrow/return UI and TanStack Query hooks (separate frontend task).
- **Acceptance Criteria:**
  - [ ] `POST /api/loans` enforces `MEMBER` role (`403 FORBIDDEN_ROLE` for `LIBRARIAN`), runs in a single ACID transaction with Member row lock, enforces all 5 eligibility/inventory rules (`UNPAID_FINES_BLOCKED`, `OVERDUE_LOANS_BLOCKED`, `LOAN_LIMIT_REACHED` with `{ max: 3 }`, `DUPLICATE_ACTIVE_LOAN`, `BOOK_NOT_FOUND` / `BOOK_OUT_OF_STOCK`), decrements `availableCopies`, sets `dueAt` to 14-day `23:59 Africa/Cairo` in UTC, and returns `201 { loan }`.
  - [ ] Concurrent borrow tests against PostgreSQL verify: (a) two simultaneous requests for the last copy succeed for at most one member (other gets `409 BOOK_OUT_OF_STOCK`), and (b) simultaneous requests from the same member cannot exceed 3 active loans.
  - [ ] `POST /api/loans/:id/return` enforces `LIBRARIAN` role (`403 FORBIDDEN_ROLE` for `MEMBER`), runs in a single ACID transaction with Loan row lock, restores `availableCopies`, creates an `UNPAID` fine (`lateDays * 5 EGP`) only when returned past `dueAt`, returns `200 { loan, fine }`, and rejects already-returned loans with `409 LOAN_ALREADY_RETURNED` (and missing IDs with `404 LOAN_NOT_FOUND`).
  - [ ] `GET /api/loans/me` enforces `MEMBER` role and returns paginated `MemberLoanResponse[]` with dynamic `isOverdue`, `liveLateDays`, `liveAccruedFineEgp`, and `summary: { activeCount, maxConcurrentLoans: 3, overdueCount }`.
  - [ ] `GET /api/loans` enforces `LIBRARIAN` role and returns paginated `LibrarianLoanResponse[]` with `status`, `overdueOnly`, and `q` filtering.
  - [ ] `loans` imports only `CatalogFacade` and `FinesFacade` (never internal `catalog`/`fines` slices or controllers).
  - [ ] Lint, typecheck, and all Vitest unit + integration tests for `apps/api` pass.

## Why

[P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md) and [P004](../PRDs/P004-loan-duration-and-return.md) define the core borrowing and return lifecycle that connects Members, catalog inventory (`catalog`), and overdue fines (`fines`). Completing `loans` finishes the entire `apps/api` backend domain surface so frontend development can build against real, verified endpoints.

## How

1. Create `apps/api/src/modules/loans/domain/loan-rules.ts` with pure `computeLoanDueDate` and `evaluateLoanOverdueStatus` helpers (delegating Cairo timezone math to `apps/api/src/common/time/cairo-time.ts`) plus colocated `loan-rules.spec.ts`.
2. Implement the four vertical slices under `apps/api/src/modules/loans/slices/`:
   - `borrow-book/borrow-book.use-case.ts` (interactive `prisma.$transaction` using `$queryRaw` `FOR UPDATE` on `users`, calling `FinesFacade.hasUnpaidFines` and `CatalogFacade.decrementAvailableCopies`, creating the `ACTIVE` loan, and mapping the response).
   - `return-book/return-book.use-case.ts` (interactive `prisma.$transaction` using `$queryRaw` `FOR UPDATE` on `loans`, updating loan status/audit fields, calling `CatalogFacade.incrementAvailableCopies`, conditionally calling `FinesFacade.recordFine`, and returning `{ loan, fine }`).
   - `list-my-loans/list-my-loans.use-case.ts` (paginated Member loans + `activeCount` and `overdueCount` summary counts).
   - `list-all-loans/list-all-loans.use-case.ts` (paginated Librarian loans with `status`, `overdueOnly`, and case-insensitive `q` filters across `member` and `book`).
3. Create thin `apps/api/src/modules/loans/loans.controller.ts` at `@Controller('loans')` with `@Roles('MEMBER')` on `POST ''` and `GET 'me'`, and `@Roles('LIBRARIAN')` on `GET ''` and `POST ':id/return'`.
4. Create `apps/api/src/modules/loans/loans.module.ts` importing `CatalogModule` and `FinesModule`, and register `LoansModule` in `apps/api/src/app.module.ts`.
5. Write colocated Vitest unit tests (`*.spec.ts`) for `domain/` and all four slices, plus `apps/api/test/loans.e2e-spec.ts` covering role enforcement, all borrow blocking conditions (`UNPAID_FINES_BLOCKED`, `OVERDUE_LOANS_BLOCKED`, `LOAN_LIMIT_REACHED`, `DUPLICATE_ACTIVE_LOAN`, `BOOK_OUT_OF_STOCK`, `BOOK_NOT_FOUND`), concurrency races (`Promise.all`), on-time vs. overdue returns with fine creation, double-return rejection (`LOAN_ALREADY_RETURNED`), re-borrowing after return + fine settlement, and Member/Librarian listing filters.

### Verification

- Run `pnpm --filter @mini-library/api lint`.
- Run `pnpm --filter @mini-library/api typecheck`.
- Run `pnpm --filter @mini-library/api test` (unit + loans integration & concurrency tests against PostgreSQL test DB).

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
