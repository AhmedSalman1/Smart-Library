# TASK-016: Add Full-Stack Browser E2E Test Suite (Playwright)

## Metadata

- **ID:** `TASK-016`
- **Status:** Ready
- **Area:** Full-Stack
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T002, T003, T004, T006, T007
- **Dependencies:** TASK-014, TASK-015

## What

- **Problem / Goal:** Add an automated full-stack browser E2E test suite using Playwright under a root `e2e/` directory (Chromium by default) that exercises `apps/web` against a live `apps/api` and PostgreSQL 17 test database, verifying critical Guest, Member, and Librarian user journeys plus EN/AR RTL and Dark/Light theme switching.
- **Scope (In):**
  - Install `@playwright/test` and configure `playwright.config.ts` at the repo root targeting `e2e/` with **Chromium only** by default, plus a root `pnpm test:e2e` script in `package.json`.
  - Configure Playwright `webServer` entries to boot `apps/api` (backed by `TEST_DATABASE_URL`, waiting on `GET /api/health` from `TASK-015`) and `apps/web` (with `API_BASE_URL` pointing to the test API instance).
  - Add deterministic test-database reset/seed helpers under `e2e/helpers/` so E2E specs are isolated and repeatable (including seeding an overdue active loan for deterministic fine-settlement testing).
  - Cover core end-to-end user flows across `P001`–`P005`:
    - **Guest & Public Catalog (`P002`):** Browse catalog on `/`, search by title/author, filter by category and availability, open Book Details dialog, and verify unauthenticated Borrow redirects to `/login`.
    - **Member Auth & Borrowing (`P001`, `P003`):** Register a new Member on `/register`, borrow a book from `/`, verify `availableCopies` decrements and the loan appears on `/my-loans`, and verify 3-book limit / duplicate-book blocking UI feedback.
    - **Librarian Returns & Overdue Fines (`P004`, `P005`):** Log in as seeded Librarian, confirm an on-time return and an overdue return on `/librarian/loans`, verify fine creation on `/my-fines` and `/librarian/fines`, confirm Member borrowing is blocked while an unpaid fine exists, and settle the fine via **Mark Paid** to unblock borrowing.
    - **Role Guards (`P001`):** Verify Guest redirects from `/my-loans`, `/my-fines`, `/librarian/loans`, `/librarian/fines` and Member redirects from Librarian routes.
    - **i18n/RTL & Dual-Theme (`T006`, `T007`):** Toggle `LanguageToggle` (`en` LTR ↔ `ar` RTL) verifying `<html lang dir>` and Arabic UI copy without URL changes, and toggle `ThemeToggle` (Dark ↔ Light) verifying `.dark` class switching.
- **Out of Scope:**
  - Multi-browser matrix (Firefox / WebKit) by default.
  - Visual screenshot regression testing / pixel-diff baselines.
  - Load/stress testing or mocking `apps/api` responses (tests must exercise the real API + PostgreSQL stack).
- **Acceptance Criteria:**
  - [ ] `playwright.config.ts` targets `e2e/` with Chromium as the default project, and `pnpm test:e2e` starts `apps/api` (ready via `GET /api/health`) and `apps/web` against `TEST_DATABASE_URL`.
  - [ ] Guest catalog browsing/filtering, Member registration/borrowing/blocking, Librarian return/fine settlement, and role-guard redirects all pass end-to-end.
  - [ ] EN/AR RTL switching (cookie-based, zero URL prefix) and Dark/Light theme toggling are verified in the browser.
  - [ ] `pnpm lint`, `pnpm typecheck`, and existing Vitest suites continue to pass.

## Why

`apps/api` has Vitest E2E tests and `apps/web` has unit tests for API wrappers, query keys, and utilities, but no automated test currently verifies the full browser-to-Next.js-rewrite-to-NestJS-to-PostgreSQL integration (`HttpOnly` cookies, TanStack Query cache invalidation across views, Radix dialogs, and RTL/theme behavior).

## How

1. Add `@playwright/test` to root `devDependencies`, create `playwright.config.ts` (targeting `e2e/`, single Chromium project, sequential workers for shared DB isolation), and add `"test:e2e": "playwright test"` to root `package.json`.
2. Configure `webServer` in `playwright.config.ts` to run `apps/api` with `DATABASE_URL=$TEST_DATABASE_URL` (readiness URL `http://localhost:3001/api/health`) and `apps/web` with `API_BASE_URL=http://localhost:3001`.
3. Create `e2e/helpers/db.ts` to reset and seed `TEST_DATABASE_URL` deterministically (reusing seeded Librarian + sample books, plus helper functions for creating overdue loans).
4. Write focused Playwright specs under `e2e/`:
   - `e2e/catalog-and-guest.spec.ts`
   - `e2e/member-auth-and-borrowing.spec.ts`
   - `e2e/librarian-returns-and-fines.spec.ts`
   - `e2e/i18n-rtl-and-theme.spec.ts`
5. Ensure `eslint.config.mjs` and root/E2E TypeScript config cover `e2e/` and `playwright.config.ts` cleanly.

### Verification

- Run `pnpm test:e2e` against Docker PostgreSQL 17 (`TEST_DATABASE_URL`).
- Run `pnpm lint` and `pnpm typecheck`.

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** Updated: added root `e2e/` (Playwright browser E2E suite, Chromium default) to Top-Level Repository Structure.
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** No change
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
