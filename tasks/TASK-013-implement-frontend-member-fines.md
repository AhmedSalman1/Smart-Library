# TASK-013: Implement Frontend Member Fines (`/my-fines`)

## Metadata

- **ID:** `TASK-013`
- **Status:** Ready
- **Area:** Frontend
- **Related PRDs:** P005, P003
- **Related TDRs:** T002, T005, T006, T007
- **Dependencies:** TASK-007, TASK-009, TASK-010, TASK-012

## What

- **Problem / Goal:** Implement the Member side of the `fines` frontend feature (`apps/web/src/features/fines/`) and build the `/my-fines` page so authenticated Members can inspect their unpaid and paid overdue fines, see their total balance in EGP, and understand when unpaid fines block new borrowing.
- **Scope (In):**
  - `apps/web/src/features/fines/api/`:
    - Typed API wrappers using `apiFetch` and `@mini-library/shared/fines` types:
      - `buildMemberFinesQueryString(query)` for `MemberFinesQuery` (`status`, `page`, `limit`).
      - `listMyFines(query)` -> `GET /api/fines/me` (`MemberFinesQuery` -> `MemberFinesListResponse`).
  - `apps/web/src/features/fines/hooks/`:
    - `fineKeys` query key factory (`all`, `myLists`, `myList(filters)`, plus reserved namespaces for upcoming Librarian queries).
    - `useMyFines(filters, options?)` TanStack Query hook with `placeholderData: keepPreviousData`.
  - `apps/web/src/features/fines/components/`:
    - `FinesSummary`:
      - `20px` Feature Card KPI strip (`Card` `variant="feature"`, `RevealSection`) showing:
        - Total Unpaid Balance (`summary.totalUnpaidEgp` formatted via `useLibraryFormatter().formatEgp`, highlighted with `destructive` styling when `> 0`).
        - Unpaid Fines Count (`summary.unpaidCount`).
        - Fine Rate reference (`FINE_PER_DAY_EGP` = `5 EGP / late day`, no grace period, manual desk settlement per P005).
      - Prominent localized alert banner when `summary.unpaidCount > 0` explaining that new borrowing is blocked until a Librarian marks all unpaid fines as `Paid` (P003, P005).
    - `MemberFinesList` & `MyFinesView`:
      - Status filter bar (`All` / `UNPAID` / `PAID`) resetting pagination to page `1` on change.
      - `10px` Content Cards (`Card` `variant="content"`) per fine displaying book title, author, `lateDays` count, `amountEgp` formatted in EGP, semantic status badge (`destructive` for `UNPAID`, `success` for `PAID`), Cairo-formatted `createdAt` date, and Cairo-formatted `paidAt` timestamp when settled.
      - Loading skeletons, empty state, error state with retry, and RTL-safe pagination (`rtl:rotate-180`).
  - Public barrel `apps/web/src/features/fines/index.ts` exporting `fineKeys`, Member hooks, and Member components.
  - Thin App Router page `apps/web/src/app/(member)/my-fines/page.tsx` (protected by the `(member)/layout.tsx` `RoleGate` for `MEMBER`) rendering `<MyFinesView />`.
  - Complete EN/AR copy in `apps/web/messages/{en,ar}.json` under `fines`.
  - Vitest unit tests for `buildMemberFinesQueryString` and `fineKeys`.
- **Out of Scope:**
  - Online payment checkout or member self-payment (explicitly out of scope per P005; fines are settled manually by a Librarian).
  - Librarian `/librarian/fines` table and `POST /api/fines/:id/pay` (`TASK-014`).
  - Fine waivers or discounts (out of scope per P005).
- **Acceptance Criteria:**
  - [ ] `/my-fines` is guarded by `RoleGate` (`allowedRoles={['MEMBER']}`), redirecting Guests to `/login?next=/my-fines` and Librarians to `/librarian/fines`.
  - [ ] `FinesSummary` renders `20px` Feature KPI cards displaying `summary.unpaidCount` and `summary.totalUnpaidEgp` formatted in localized EGP (`5 EGP` / `5 ج.م`), plus a borrowing-block banner whenever `unpaidCount > 0`.
  - [ ] Filtering by `All`, `UNPAID`, or `PAID` calls `GET /api/fines/me` with the matching `status` parameter and resets to page `1`.
  - [ ] Each fine card renders book title, author, `lateDays`, formatted `amountEgp`, semantic `UNPAID` (`destructive`) or `PAID` (`success`) badge, and Cairo-formatted timestamps (`createdAt` and `paidAt` when paid).
  - [ ] Loading skeletons, empty state, error state with retry, and pagination render cleanly in both English (LTR) and Arabic (RTL) using CSS logical properties only, and in both Dark and Light modes.
  - [ ] `src/app/(member)/my-fines/page.tsx` remains a thin shell importing strictly from `@/features/fines`.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[P005](../PRDs/P005-overdue-fines.md) requires transparent fine visibility for Members (5 EGP/day, `UNPAID`/`PAID` status, manual desk settlement), and [P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md) blocks borrowing while any unpaid fine exists. Implementing `/my-fines` completes the Member dashboard experience and establishes `fineKeys` for the Librarian workspace (`TASK-014`).

## How

1. Create `apps/web/src/features/fines/api/fines-api.ts` with `buildMemberFinesQueryString` and `listMyFines` using `apiFetch` and `@mini-library/shared/fines`.
2. Create `apps/web/src/features/fines/hooks/` (`fine-keys.ts`, `use-my-fines.ts`) using TanStack Query.
3. Implement `apps/web/src/features/fines/components/`:
   - `fines-summary.tsx` (`Card` `feature` variant KPI strip + unpaid borrowing-block banner).
   - `member-fine-card.tsx` and `member-fines-list.tsx` (`Card` `content` variant, semantic `Badge`, `useLibraryFormatter()` for EGP & Cairo dates, skeletons, empty/error states).
   - `my-fines-view.tsx` coordinating status filter state, `FinesSummary`, `MemberFinesList`, and RTL-safe pagination.
4. Export the public surface from `apps/web/src/features/fines/index.ts`.
5. Create the thin route page `apps/web/src/app/(member)/my-fines/page.tsx` (inheriting `RoleGate` from `apps/web/src/app/(member)/layout.tsx`).
6. Populate the `fines` namespace in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, and add Vitest unit tests (`fines-api.spec.ts`, `fine-keys.spec.ts`).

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
