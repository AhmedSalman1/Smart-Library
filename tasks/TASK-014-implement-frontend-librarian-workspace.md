# TASK-014: Implement Frontend Librarian Workspace (`/librarian/loans` & `/librarian/fines`)

## Metadata

- **ID:** `TASK-014`
- **Status:** Ready
- **Area:** Frontend
- **Related PRDs:** P004, P005
- **Related TDRs:** T002, T005, T006, T007
- **Dependencies:** TASK-007, TASK-008, TASK-010, TASK-012, TASK-013

## What

- **Problem / Goal:** Complete the Librarian operational workspace in `apps/web` by adding Librarian loan return processing (`/librarian/loans`) and Librarian fine settlement (`/librarian/fines`), backed by `RoleGate`, bordered data tables, search/filter controls, and confirmation dialogs.
- **Scope (In):**
  - Extend `apps/web/src/features/loans/` for Librarian operations:
    - API wrappers (`api/loans-api.ts`):
      - `buildLibrarianLoansQueryString(query)` for `LibrarianLoansQuery` (`status`, `overdueOnly`, `q`, `page`, `limit`).
      - `listAllLoans(query)` -> `GET /api/loans` (`LibrarianLoansListResponse`).
      - `returnBook(loanId)` -> `POST /api/loans/:id/return` (`ReturnBookResponse`).
    - Hooks (`hooks/`):
      - `useAllLoans(filters)` using `loanKeys.allList(filters)` and `placeholderData: keepPreviousData`.
      - `useReturnBook()` invalidating `loanKeys.all`, `catalogKeys.all` (`@/features/catalog`), and `fineKeys.all` (`@/features/fines`) on success.
    - Components (`components/`):
      - `LibrarianReturnsTable` & `LibrarianLoansView`:
        - Filter bar with debounced search (`q` by member name/email or book title/author), status filter (`All` / `ACTIVE` / `RETURNED`), `overdueOnly` toggle, and Reset Filters button (resetting to page `1` on filter change).
        - `10px` bordered `bg-surface` data table (`border-border-card`, `text-muted` `14px` uppercase/tracked header, `1px solid var(--border)` row dividers, `hover:bg-surface-hover`, horizontal overflow wrapper for mobile) displaying book title/author, member name/email, Cairo-formatted `borrowedAt` and `dueAt`, semantic status badge (`warning` Active, `destructive` Overdue with live accruing EGP fine, `neutral` Returned with `returnedAt`), and a one-click **Confirm Return** primary pill button on `ACTIVE` rows.
        - **Confirm Return** `Dialog` (`backdropFade` + `dialogSurface`) summarizing the loan (book, member, Cairo due date, and estimated overdue fine if `isOverdue`), calling `POST /api/loans/:id/return`, handling domain errors (`LOAN_NOT_FOUND`, `LOAN_ALREADY_RETURNED`, `FORBIDDEN_ROLE`), and showing localized confirmation feedback (including finalized `lateDays` and `amountEgp` when `response.fine !== null`).
        - Loading skeletons, empty state, error state with retry, and RTL-safe pagination.
  - Extend `apps/web/src/features/fines/` for Librarian operations:
    - API wrappers (`api/fines-api.ts`):
      - `buildLibrarianFinesQueryString(query)` for `LibrarianFinesQuery` (`status`, `q`, `page`, `limit`).
      - `listAllFines(query)` -> `GET /api/fines` (`LibrarianFinesListResponse`).
      - `payFine(fineId)` -> `POST /api/fines/:id/pay` (`PayFineResponse`).
    - Hooks (`hooks/`):
      - `useAllFines(filters)` using `fineKeys.allList(filters)` and `placeholderData: keepPreviousData`.
      - `usePayFine()` invalidating `fineKeys.all` on success.
    - Components (`components/`):
      - `LibrarianFinesTable` & `LibrarianFinesView`:
        - Filter bar with debounced search (`q` by member name/email or book title/author), status filter (`All` / `UNPAID` / `PAID`), and Reset Filters button (resetting to page `1` on filter change).
        - `10px` bordered `bg-surface` data table displaying member name/email, book title/author, `lateDays`, EGP-formatted `amountEgp`, semantic status badge (`destructive` `UNPAID`, `success` `PAID`), Cairo-formatted `createdAt` / `paidAt`, and a one-click **Mark Paid** primary pill button on `UNPAID` rows.
        - **Mark Paid** `Dialog` (`backdropFade` + `dialogSurface`) summarizing the fine (member, book, `lateDays`, `amountEgp`), calling `POST /api/fines/:id/pay`, handling domain errors (`FINE_NOT_FOUND`, `FINE_ALREADY_PAID`, `FORBIDDEN_ROLE`), and showing localized settlement confirmation feedback.
        - Loading skeletons, empty state, error state with retry, and RTL-safe pagination.
  - Route group layout & thin App Router pages:
    - `apps/web/src/app/(librarian)/layout.tsx` wrapping children in `<RoleGate allowedRoles={['LIBRARIAN']}>`.
    - `apps/web/src/app/(librarian)/librarian/loans/page.tsx` rendering `<LibrarianLoansView />`.
    - `apps/web/src/app/(librarian)/librarian/fines/page.tsx` rendering `<LibrarianFinesView />`.
  - Complete EN/AR copy in `apps/web/messages/{en,ar}.json` under `loans` and `fines` for Librarian tables, filters, dialogs, and feedback banners.
  - Vitest unit tests for `buildLibrarianLoansQueryString`, `buildLibrarianFinesQueryString`, and Librarian query keys.
- **Out of Scope:**
  - Catalog CRUD (adding/editing/deleting books) or Librarian user management (out of scope per P001–P005).
  - Fine waivers, partial payments, or online payment gateways (out of scope per P005).
  - Loan renewals or lost/damaged book workflows (out of scope per P004).
- **Acceptance Criteria:**
  - [ ] `/librarian/loans` and `/librarian/fines` are guarded by `RoleGate` (`allowedRoles={['LIBRARIAN']}`), redirecting Guests to `/login?next=<pathname>` and Members to `/`.
  - [ ] `/librarian/loans` supports searching (`q`), filtering by `status` and `overdueOnly`, pagination, and confirming returns via a confirmation dialog backed by `POST /api/loans/:id/return`.
  - [ ] Confirming a return invalidates `loanKeys`, `catalogKeys`, and `fineKeys`, updates the table row to `RETURNED`, and displays localized feedback noting any finalized overdue fine (`lateDays`, `amountEgp`) when late.
  - [ ] `/librarian/fines` supports searching (`q`), filtering by `status` (`UNPAID` / `PAID`), pagination, and settling unpaid fines via a confirmation dialog backed by `POST /api/fines/:id/pay`.
  - [ ] Marking a fine paid invalidates `fineKeys`, updates the row to `PAID` with its Cairo-formatted `paidAt` timestamp, and handles `FINE_ALREADY_PAID` / `LOAN_ALREADY_RETURNED` gracefully with localized error copy.
  - [ ] Both tables follow `Engineering/design-system/components.md` Section 7 (`10px` bordered `bg-surface`, `1px` dividers, zero drop shadows, CSS logical properties only) and render cleanly in EN (LTR), AR (RTL), Dark mode, and Light mode.
  - [ ] `src/app/(librarian)/librarian/loans/page.tsx` and `src/app/(librarian)/librarian/fines/page.tsx` remain thin shells importing strictly from `@/features/loans` and `@/features/fines`.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[P004](../PRDs/P004-loan-duration-and-return.md) and [P005](../PRDs/P005-overdue-fines.md) designate Librarians as the sole authority for confirming physical book returns and marking overdue fines as paid. Completing `/librarian/loans` and `/librarian/fines` finishes the end-to-end Mini Library MVP across all five approved PRDs (`P001`–`P005`).

## How

1. Extend `apps/web/src/features/loans/api/loans-api.ts` with `buildLibrarianLoansQueryString`, `listAllLoans`, and `returnBook`, and add `useAllLoans` and `useReturnBook` (invalidating `loanKeys.all`, `catalogKeys.all`, and `fineKeys.all`) under `apps/web/src/features/loans/hooks/`.
2. Implement `apps/web/src/features/loans/components/librarian-returns-table.tsx`, `confirm-return-dialog.tsx`, and `librarian-loans-view.tsx`, and export `LibrarianLoansView` from `apps/web/src/features/loans/index.ts`.
3. Extend `apps/web/src/features/fines/api/fines-api.ts` with `buildLibrarianFinesQueryString`, `listAllFines`, and `payFine`, and add `useAllFines` and `usePayFine` (invalidating `fineKeys.all`) under `apps/web/src/features/fines/hooks/`.
4. Implement `apps/web/src/features/fines/components/librarian-fines-table.tsx`, `confirm-pay-fine-dialog.tsx`, and `librarian-fines-view.tsx`, and export `LibrarianFinesView` from `apps/web/src/features/fines/index.ts`.
5. Create `apps/web/src/app/(librarian)/layout.tsx` (`RoleGate` for `LIBRARIAN`) and thin route pages `apps/web/src/app/(librarian)/librarian/loans/page.tsx` and `apps/web/src/app/(librarian)/librarian/fines/page.tsx`.
6. Add all Librarian EN/AR strings in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, and add Vitest unit tests for Librarian query string builders and query keys.

### Verification

- Run `pnpm --filter @mini-library/web lint`.
- Run `pnpm --filter @mini-library/web typecheck`.
- Run `pnpm --filter @mini-library/web test`.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** No change
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
