# TASK-011: Implement Frontend `catalog` Feature & Public Book Browsing (`/`, Search, Filters & Details)

## Metadata

- **ID:** `TASK-011`
- **Status:** Ready
- **Area:** Frontend
- **Related PRDs:** P002
- **Related TDRs:** T002, T005, T006, T007
- **Dependencies:** TASK-006, TASK-009, TASK-010

## What

- **Problem / Goal:** Implement the `catalog` frontend feature module (`apps/web/src/features/catalog/`) and the hybrid-rendered public catalog landing page (`/`) so Guests, Members, and Librarians can browse books, search by title or author, filter by category and availability, paginate results, and inspect book details.
- **Scope (In):**
  - `apps/web/src/features/catalog/api/`:
    - Typed API wrappers using `apiFetch` and `@mini-library/shared/catalog` types:
      - `listBooks(query)` -> `GET /api/books` (`BookFilterQuery` -> `PaginatedBooksResponse`).
      - `listCategories()` -> `GET /api/books/categories` (`CategoriesResponse`).
      - `getBook(id)` -> `GET /api/books/:id` (`BookDetailsResponse`).
    - Server-side initial fetch helper for `src/app/page.tsx` calling `API_BASE_URL` directly (with graceful fallback to client-side fetching if `apps/api` is unavailable during SSR) per `Engineering/architecture.md` AQ4.
  - `apps/web/src/features/catalog/hooks/`:
    - `catalogKeys` query key factory (`all`, `lists`, `list(filters)`, `categories`, `detail(id)`).
    - `useBooks(filters, initialData?)` (TanStack Query hook with `placeholderData: keepPreviousData` for smooth pagination/filtering).
    - `useCategories(initialData?)`.
    - `useBook(id, enabled)` for loading full book details (`isbn`, `createdAt`, copy counts).
  - `apps/web/src/features/catalog/components/`:
    - `CatalogHero`: Hero section with `.bg-ambient-glow`, `.text-gradient-signature` highlight word, localized headline/subtitle, and `RevealSection` fade-up reveal.
    - `CatalogFilters`: `10px`-bordered filter bar (`bg-surface`, `border-border-card`) with debounced search input (`q` across title/author), category `Select` populated from `/api/books/categories`, `availableOnly` toggle, and Reset Filters secondary pill button.
    - `BookCard` & `BookList`: Responsive grid of `10px` Content Cards (`bg-surface`, `border-border-card`, `cardHover`) displaying book title (`text-heading`), author (`text-muted`), category tag pill, copy availability badge (`X / Y Available` in `success` when `availableCopies >= 1`, `Unavailable` in `destructive` when `0`), secondary **View Details** button, and an extensible action slot (showing a Guest "Sign in to borrow" link to `/login` when unauthenticated, and ready for `BorrowButton` in the upcoming frontend `loans` task).
    - `BookDetailsDialog`: `shadcn/ui Dialog` (`backdropFade` + `dialogSurface`) fetching `useBook(id)` to display full metadata (title, author, category, optional ISBN, `availableCopies / totalCopies`, and formatted Cairo `createdAt` date) plus graceful `BOOK_NOT_FOUND` error handling.
    - `CatalogPagination`: Accessible previous/next pagination controls using `rtl:rotate-180` on directional chevrons and localized page indicator (`Page X of Y`).
    - `CatalogView`: Interactive `"use client"` container composing `CatalogHero`, `CatalogFilters`, `BookList` (with loading skeletons and empty state), `CatalogPagination`, and `BookDetailsDialog`.
  - Public barrel `apps/web/src/features/catalog/index.ts` exporting `catalogKeys`, hooks, and components.
  - Thin Server Component shell `apps/web/src/app/page.tsx` performing the initial catalog & categories fetch (AQ4 hybrid rendering) and rendering `<CatalogView initialBooks={...} initialCategories={...} />`.
  - Complete EN/AR copy in `apps/web/messages/{en,ar}.json` under `catalog`.
  - Vitest unit tests for `catalog` query string serialization (`BookFilterQuery` -> URLSearchParams) and `catalogKeys`.
- **Out of Scope:**
  - Instant book borrowing mutation (`POST /api/loans`) and `BorrowButton` (next task: frontend `loans` feature).
  - Waitlists, reservations, reviews, or Librarian catalog CRUD (out of scope per P002).
  - Bilingual database columns for book titles/authors (catalog content remains single-field UTF-8 per T007).
- **Acceptance Criteria:**
  - [ ] Guests and authenticated users can browse `/` without logging in; initial load uses the Server Component shell (AQ4) and interactive filtering/pagination runs via TanStack Query.
  - [ ] Searching by title or author (`q`), filtering by `category`, toggling `availableOnly`, and resetting filters all call `GET /api/books` with matching query parameters and reset to page `1` when filter criteria change.
  - [ ] Category dropdown loads distinct sorted categories from `GET /api/books/categories`.
  - [ ] Each `BookCard` shows title, author, category badge, and semantic availability badge (`success` when `availableCopies >= 1`, `destructive` when `0`) in `10px` flat cards with `1px` borders and zero drop shadows.
  - [ ] Clicking **View Details** opens `BookDetailsDialog` backed by `GET /api/books/:id` showing ISBN (when present) and full copy availability.
  - [ ] Loading skeletons, empty-search state (with Reset Filters action), and localized error states render cleanly in both English (LTR) and Arabic (RTL) and in both Dark and Light modes.
  - [ ] `src/app/page.tsx` remains a thin Server Component shell importing strictly from `@/features/catalog`.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[P002](../PRDs/P002-catalog-browsing-and-availability.md) makes the public searchable catalog the primary entry point for Guests, Members, and Librarians, and [Engineering/architecture.md](../Engineering/architecture.md) Section 3 (`AQ4`) specifies hybrid Server Component + TanStack Query rendering for `/`. Building `features/catalog` now also establishes `catalogKeys` and `BookCard` action slots so the upcoming `loans` feature can plug in `BorrowButton` and cache invalidation cleanly.

## How

1. Create `apps/web/src/features/catalog/api/catalog-api.ts` with `buildBooksQueryString`, `listBooks`, `listCategories`, and `getBook` (client `apiFetch`), plus `apps/web/src/features/catalog/api/catalog-server.ts` for initial SSR data loading in `src/app/page.tsx` (with `try/catch` fallback to `undefined`).
2. Create `apps/web/src/features/catalog/hooks/` (`catalog-keys.ts`, `use-books.ts`, `use-categories.ts`, `use-book.ts`) using TanStack Query.
3. Implement `apps/web/src/features/catalog/components/`:
   - `catalog-hero.tsx` (`.bg-ambient-glow`, `.text-gradient-signature`, `RevealSection`).
   - `catalog-filters.tsx` (debounced search `Input`, category `Select`, `availableOnly` toggle, Reset button).
   - `book-card.tsx` and `book-list.tsx` (`Card` `content` variant, `MotionCard`, semantic `Badge`, loading skeletons, empty state, Guest sign-in hint / extensible action slot).
   - `book-details-dialog.tsx` (`Dialog` + `useBook`, displaying ISBN, copies, and Cairo-formatted date).
   - `catalog-pagination.tsx` (RTL-safe `ChevronLeft`/`ChevronRight` with `rtl:rotate-180`).
   - `catalog-view.tsx` coordinating filter state, pagination, and selected book dialog.
4. Export the public surface in `apps/web/src/features/catalog/index.ts`.
5. Update `apps/web/src/app/page.tsx` as a thin Server Component passing `initialBooks` and `initialCategories` to `<CatalogView />`.
6. Populate the `catalog` namespace in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, and add Vitest unit tests for query-string building and `catalogKeys`.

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
