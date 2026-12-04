# TASK-006: Implement Backend `catalog` Module (`books`, `categories`, `CatalogFacade`)

## Metadata

- **ID:** `TASK-006`
- **Status:** Ready
- **Area:** Backend
- **Related PRDs:** P002
- **Related TDRs:** T003, T004, T005, T007
- **Dependencies:** TASK-004

## What

- **Problem / Goal:** Implement the `catalog` domain module in `apps/api` using Vertical Slice Architecture to serve public catalog browsing, search, filtering, distinct category listing, and single-book detail retrieval, plus an exported `CatalogFacade` for transactional copy-inventory updates used by `loans`.
- **Scope (In):**
  - `apps/api/src/modules/catalog/slices/`:
    - `list-books/` (`GET /api/books`, `@Public()`): validates query via `BookFilterQuerySchema` (`q?`, `category?`, `availableOnly?`, `page`, `limit` defaulting to `12`), performs case-insensitive search across `title` and `author`, filters by exact `category` and `availableCopies >= 1` when `availableOnly=true`, and returns `200` `PaginatedBooksResponse` (`items`, `meta`).
    - `list-categories/` (`GET /api/books/categories`, `@Public()`): queries distinct non-empty book categories sorted alphabetically and returns `200` `CategoriesResponse` (`{ categories: string[] }`).
    - `get-book-details/` (`GET /api/books/:id`, `@Public()`): validates `:id` via `BookIdParamSchema` (`400 VALIDATION_UUID_INVALID` on invalid UUID), returns `200` `BookDetailsResponse` (`{ book: { id, title, author, isbn, category, totalCopies, availableCopies, createdAt } }`), or throws `404 BOOK_NOT_FOUND` when no book matches.
  - `apps/api/src/modules/catalog/catalog.facade.ts`:
    - Controlled cross-module API accepting an optional `Prisma.TransactionClient` (`tx`) so `loans` can coordinate ACID transactions while `catalog` retains exclusive write ownership of `books`:
      - `decrementAvailableCopies(bookId, tx?)`: verifies book existence (`404 BOOK_NOT_FOUND`) and performs conditional atomic decrement (`availableCopies >= 1`), throwing `409 BOOK_OUT_OF_STOCK` when `0` rows are updated.
      - `incrementAvailableCopies(bookId, tx?)`: atomically increments `availableCopies` by `1` (bounded by DB `CHECK (available_copies <= total_copies)`).
  - Thin `catalog.controller.ts` (declaring static `categories` route before `:id` so `/api/books/categories` is never captured by `:id`) and `catalog.module.ts` exporting `CatalogFacade` and wired into `AppModule`.
  - Colocated Vitest unit tests (`*.spec.ts`) for each slice and `CatalogFacade`, plus Vitest integration tests (`apps/api/test/catalog.e2e-spec.ts`) against PostgreSQL test DB.
- **Out of Scope:**
  - Catalog CRUD / book inventory management by Librarians (out of scope per P002).
  - Book borrowing, reservations, or waitlists (borrowing is handled in `TASK-008`; waitlists are out of scope per P002).
  - Frontend catalog UI and TanStack Query hooks (separate frontend task).
- **Acceptance Criteria:**
  - [ ] `GET /api/books` is publicly accessible without auth cookies, supports `q` (case-insensitive `title`/`author`), `category`, `availableOnly`, `page`, and `limit` (default `12`, max `50`), and returns `200` matching `PaginatedBooksResponseSchema`.
  - [ ] `GET /api/books/categories` is publicly accessible and returns `200 { categories }` containing distinct sorted categories matching `CategoriesResponseSchema`.
  - [ ] `GET /api/books/:id` is publicly accessible, returns `200 { book }` matching `BookDetailsResponseSchema`, returns `400 VALIDATION_ERROR` (`VALIDATION_UUID_INVALID`) for malformed UUIDs, and returns `404 BOOK_NOT_FOUND` for unknown UUIDs.
  - [ ] `CatalogFacade` is exported from `CatalogModule`, accepts an optional Prisma transaction client, enforces `404 BOOK_NOT_FOUND` vs. `409 BOOK_OUT_OF_STOCK` on conditional atomic decrement, and atomically increments `availableCopies` on return.
  - [ ] `catalog` depends only on `common` and `@mini-library/shared` (no imports from `auth`, `loans`, or `fines`).
  - [ ] Lint, typecheck, and all Vitest unit + integration tests for `apps/api` pass.

## Why

[P002](../PRDs/P002-catalog-browsing-and-availability.md) defines public catalog browsing, search, filtering, and availability tracking as the entry point for discovering books. In addition, [Architecture](../Engineering/architecture.md) specifies that `loans` depends on `CatalogFacade` for transactional inventory updates, so `catalog` must be implemented before `loans`.

## How

1. Create `apps/api/src/modules/catalog/catalog.facade.ts` using `PrismaService` (with optional `Prisma.TransactionClient` override) for `decrementAvailableCopies(bookId, tx?)` (using `updateMany` with `{ id: bookId, availableCopies: { gte: 1 } }` and checking existence on `count === 0` to distinguish `404 BOOK_NOT_FOUND` from `409 BOOK_OUT_OF_STOCK`) and `incrementAvailableCopies(bookId, tx?)`.
2. Implement the three vertical slices under `apps/api/src/modules/catalog/slices/`:
   - `list-books/list-books.use-case.ts` (builds Prisma `where` clause for `q`, `category`, `availableOnly`, runs `findMany` + `count` with deterministic ordering e.g. `title: 'asc'`, computes `totalPages = Math.ceil(totalItems / limit)`).
   - `list-categories/list-categories.use-case.ts` (`findMany` with `distinct: ['category']`, `orderBy: { category: 'asc' }`).
   - `get-book-details/get-book-details.use-case.ts` (`findUnique`, serializes `createdAt` to ISO-8601 UTC string, throws `AppHttpException` with `404 BOOK_NOT_FOUND` if missing).
3. Create thin `apps/api/src/modules/catalog/catalog.controller.ts` at `@Controller('books')` with `@Public()` on all routes, binding `@Query({ schema: BookFilterQuerySchema })` and `@Param({ schema: BookIdParamSchema })`, placing `@Get('categories')` above `@Get(':id')`.
4. Create `apps/api/src/modules/catalog/catalog.module.ts` exporting `CatalogFacade`, and register `CatalogModule` in `apps/api/src/app.module.ts`.
5. Write colocated Vitest unit tests (`*.spec.ts`) for all three use cases and `CatalogFacade`, and add `apps/api/test/catalog.e2e-spec.ts` covering public listing, pagination metadata, title/author search, category & availability filters, distinct categories, book details, `400` invalid UUID, and `404 BOOK_NOT_FOUND`.

### Verification

- Run `pnpm --filter @mini-library/api lint`.
- Run `pnpm --filter @mini-library/api typecheck`.
- Run `pnpm --filter @mini-library/api test` (unit + catalog integration tests against PostgreSQL test DB).

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
