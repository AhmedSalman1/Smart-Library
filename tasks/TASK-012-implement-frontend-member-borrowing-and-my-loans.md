# TASK-012: Implement Frontend Member Borrowing & My Loans (`BorrowButton` & `/my-loans`)

## Metadata

- **ID:** `TASK-012`
- **Status:** Done
- **Area:** Frontend
- **Related PRDs:** P003, P004
- **Related TDRs:** T002, T005, T006, T007
- **Dependencies:** TASK-008, TASK-010, TASK-011

## What

- **Problem / Goal:** Implement the Member side of the `loans` frontend feature (`apps/web/src/features/loans/`), wire instant book borrowing (`BorrowButton` with a Confirm Borrow dialog) into the public catalog (`/`), and build the Member `/my-loans` dashboard so authenticated Members can borrow available books and track their active, overdue, and returned loans.
- **Scope (In):**
  - `apps/web/src/features/loans/api/`:
    - Typed API wrappers using `apiFetch` and `@mini-library/shared/loans` types:
      - `buildMemberLoansQueryString(query)` for `MemberLoansQuery` (`status`, `page`, `limit`).
      - `borrowBook(input)` -> `POST /api/loans` (`BorrowBookInput` -> `BorrowBookResponse`).
      - `listMyLoans(query)` -> `GET /api/loans/me` (`MemberLoansQuery` -> `MemberLoansListResponse`).
  - `apps/web/src/features/loans/hooks/`:
    - `loanKeys` query key factory (`all`, `myLists`, `myList(filters)`, plus reserved namespaces for upcoming Librarian queries).
    - `useMyLoans(filters, options?)` TanStack Query hook with `placeholderData: keepPreviousData`.
    - `useBorrowBook()` TanStack Query mutation hook that invalidates `catalogKeys.all` (`@/features/catalog`) and `loanKeys.all` on success.
  - `apps/web/src/features/loans/components/`:
    - `BorrowButton`:
      - Shown for authenticated `MEMBER` users on catalog book cards and book details (hidden for `LIBRARIAN`, while Guests keep the existing `Sign in to borrow` link in `BookCard`).
      - Primary pill button (`Button` `variant="primary"`) with disabled UX hint when `availableCopies === 0` or the member already holds `MAX_CONCURRENT_LOANS` (`3`) active loans or already has an active loan for that book (`apps/api` remains the single source of truth).
      - Opens a **Confirm Borrow** `Dialog` (`backdropFade` + `dialogSurface` per `Engineering/design-system/motion.md`) displaying the book title, author, 14-day Cairo due-date rule (`P004`), and confirm/cancel actions.
      - Surfaces localized domain errors via `shared/utils/error-i18n` (`BOOK_OUT_OF_STOCK`, `LOAN_LIMIT_REACHED`, `DUPLICATE_ACTIVE_LOAN`, `OVERDUE_LOANS_BLOCKED`, `UNPAID_FINES_BLOCKED`) and clear localized success feedback showing the Cairo-formatted `dueAt` timestamp.
    - `MyLoansView` & `ActiveLoansList` (Member dashboard for `/my-loans`):
      - `20px` Feature Card KPI strip (`Card` `variant="feature"`, `RevealSection`):
        - Active Loans (`{activeCount} / {maxConcurrentLoans}`).
        - Next Due Date (earliest `dueAt` among active loans formatted in `Africa/Cairo` via `useLibraryFormatter()`, or localized none state).
        - Overdue Loans (`overdueCount` highlighted with `destructive` styling when `> 0`, plus a borrowing-block notice per P003).
      - Filter bar (`All` / `ACTIVE` / `RETURNED`) resetting pagination to page `1` on filter change.
      - `10px` Content Cards (`Card` `variant="content"`) per loan displaying book title, author, category badge, semantic status badge (`warning` for Active, `destructive` for Overdue, `neutral` for Returned), Cairo-formatted `borrowedAt`, `dueAt`, and `returnedAt` (when returned), live overdue details (`liveLateDays` and `liveAccruedFineEgp` formatted in EGP when `isOverdue`), and finalized fine badge/link to `/my-fines` when `loan.fine` is present.
      - Loading skeletons, empty state (with CTA link to `/`), error state with retry, and RTL-safe pagination (`rtl:rotate-180`).
  - Wire `BorrowButton` into the catalog entry without creating circular imports between `features/catalog` and `features/loans` (compose via `CatalogView`'s `renderBookAction` slot and optional action slot in `BookDetailsDialog` from a thin client wrapper used by `apps/web/src/app/page.tsx`).
  - Public barrel `apps/web/src/features/loans/index.ts` exporting `loanKeys`, Member hooks, and Member components.
  - Route group layout & thin App Router page:
    - `apps/web/src/app/(member)/layout.tsx` wrapping children in `<RoleGate allowedRoles={['MEMBER']}>`.
    - `apps/web/src/app/(member)/my-loans/page.tsx` rendering `<MyLoansView />`.
  - Complete EN/AR copy in `apps/web/messages/{en,ar}.json` under `loans`.
  - Vitest unit tests for `buildMemberLoansQueryString`, `loanKeys`, and Member borrow UX-eligibility helper logic.
- **Out of Scope:**
  - Member `/my-fines` page and `features/fines` module (`TASK-013`).
  - Librarian `/librarian/loans` returns table and `POST /api/loans/:id/return` (`TASK-014`).
  - Loan renewals, waitlists, or member self-return (out of scope per P003 and P004).
- **Acceptance Criteria:**
  - [x] Authenticated `MEMBER` users see a **Borrow Book** pill button on catalog cards and book details; confirming in the dialog calls `POST /api/loans`, decrements available copies in the UI via cache invalidation (`catalogKeys` + `loanKeys`), and displays the Cairo-formatted due date.
  - [x] Backend rejection codes (`BOOK_OUT_OF_STOCK`, `LOAN_LIMIT_REACHED`, `DUPLICATE_ACTIVE_LOAN`, `OVERDUE_LOANS_BLOCKED`, `UNPAID_FINES_BLOCKED`) render as localized English/Arabic error messages in the borrow dialog without unhandled exceptions.
  - [x] `/my-loans` is guarded by `RoleGate` (`allowedRoles={['MEMBER']}`), redirecting Guests to `/login?next=/my-loans` and Librarians to `/librarian/loans`.
  - [x] `/my-loans` displays KPI Feature Cards (`activeCount / 3`, next Cairo due date, `overdueCount`), status filter (`All` / `ACTIVE` / `RETURNED`), loan cards with Cairo timestamps and live accruing overdue fine (`liveLateDays`, `liveAccruedFineEgp`), and pagination.
  - [x] No circular imports exist between `features/catalog` and `features/loans`; cross-feature imports use public `index.ts` barrels only.
  - [x] All UI copy, badges, dialogs, and layouts render cleanly in both English (LTR) and Arabic (RTL) using CSS logical properties only, and in both Dark and Light modes.
  - [x] `src/app/(member)/my-loans/page.tsx` remains a thin shell importing strictly from `@/features/loans`.
  - [x] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md) and [P004](../PRDs/P004-loan-duration-and-return.md) define the core Member borrowing journey (instant checkout, 3-book concurrent limit, 14-day `Africa/Cairo` due dates, and overdue visibility). Implementing the Member side of `features/loans` connects the public catalog (`TASK-011`) to the backend loans API (`TASK-008`) and establishes `loanKeys` and `(member)/layout.tsx` for subsequent tasks.

## How

1. Create `apps/web/src/features/loans/api/loans-api.ts` with `buildMemberLoansQueryString`, `borrowBook`, and `listMyLoans` using `apiFetch` and `@mini-library/shared/loans`.
2. Create `apps/web/src/features/loans/hooks/` (`loan-keys.ts`, `use-my-loans.ts`, `use-borrow-book.ts`) invalidating `catalogKeys.all` and `loanKeys.all` on successful borrow.
3. Add a pure UX helper in `apps/web/src/features/loans/utils/borrow-eligibility.ts` computing client-side button disabled hints (out of stock, 3 active loans, duplicate active loan) without duplicating server enforcement.
4. Implement `apps/web/src/features/loans/components/`:
   - `borrow-button.tsx` (`Button` + Confirm Borrow `Dialog` with `backdropFade`/`dialogSurface`, localized error & success states).
   - `loan-card.tsx` and `active-loans-list.tsx` (`Card` `content` variant, semantic `Badge`, Cairo dates & EGP formatting via `useLibraryFormatter()`, skeletons, empty/error states).
   - `my-loans-view.tsx` (KPI `feature` cards, status filter pills, `ActiveLoansList`, RTL-safe pagination).
5. Export the public surface from `apps/web/src/features/loans/index.ts`.
6. Update `BookDetailsDialog` in `apps/web/src/features/catalog` to accept an optional `renderAction?: (book: BookResponse) => ReactNode` prop (propagated from `CatalogView`), and add a thin client composer used by `apps/web/src/app/page.tsx` to pass `BorrowButton` into `CatalogView` so `features/catalog` never imports `features/loans`.
7. Create `apps/web/src/app/(member)/layout.tsx` (`RoleGate` for `MEMBER`) and `apps/web/src/app/(member)/my-loans/page.tsx`.
8. Populate the `loans` namespace in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, and add Vitest unit tests (`loans-api.spec.ts`, `loan-keys.spec.ts`, `borrow-eligibility.spec.ts`).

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
