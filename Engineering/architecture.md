# Mini Library — System & Codebase Architecture

- **Document:** Engineering / Architecture
- **Status:** Approved
- **Aligned PRDs:** [P001](../PRDs/P001-member-registration-and-login.md), [P002](../PRDs/P002-catalog-browsing-and-availability.md), [P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md), [P004](../PRDs/P004-loan-duration-and-return.md), [P005](../PRDs/P005-overdue-fines.md)
- **Aligned TDRs:** [T001](../TDRs/T001-monorepo-pnpm-workspaces-and-esm.md), [T002](../TDRs/T002-frontend-nextjs-16.md), [T003](../TDRs/T003-backend-nestjs-12.md), [T004](../TDRs/T004-database-postgresql-and-prisma.md), [T005](../TDRs/T005-shared-validation-and-types-zod.md), [T006](../TDRs/T006-ui-styling-components-and-motion.md), [T007](../TDRs/T007-i18n-and-rtl.md)

> **Scope:** This document defines the macro system architecture, workspace boundaries, backend Vertical Slice Architecture, frontend Feature-Based Architecture, shared package layout, and dependency rules. Detailed database schemas/ERDs, REST API endpoint contracts, and UI/Design System specifications will live in separate documents inside `Engineering/`.

---

## 1. Macro Architecture (Modular Monolith)

The Mini Library is structured as a **pnpm Monorepo** (T001) implementing a **Modular Monolith** on the backend paired with a **pure frontend web client** and a **runtime-agnostic shared contract package**:

```mermaid
flowchart LR
    Browser["Browser (Guest / Member / Librarian)"]
    Web["apps/web\nNext.js 16 (Feature-Based)\nTanStack Query + /api/* Rewrite Proxy"]
    Api["apps/api\nNestJS 12 (Modular Monolith + Vertical Slices)\nAuth | Catalog | Loans | Fines"]
    Db[("PostgreSQL 17\n(UTC timestamptz)")]
    Shared["packages/shared\nZod v4 Schemas, Types & Constants\n(Pre-compiled Native ESM)"]

    Browser -->|"HTTP / Cookies"| Web
    Web -->|"/api/* -> REST API"| Api
    Api -->|"Prisma ORM (ACID Transactions)"| Db
    Shared -.->|"Validation & Types"| Web
    Shared -.->|"Standard Schema & Types"| Api
```

### Top-Level Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml                # GitHub Actions CI (Node 24 + pnpm + Postgres 17; manual Playwright E2E)
├── PRDs/                         # Approved business decisions (P001–P005)
├── TDRs/                         # Approved stack decisions (T001–T007)
├── Engineering/                  # Architecture, DB design, API contracts, Design System
│   ├── architecture.md
│   ├── database.md
│   ├── api-contracts.md
│   └── design-system/            # README.md, tokens.css, components.md, motion.md
├── apps/
│   ├── api/                      # NestJS 12 standalone REST API (native ESM + Vitest + Prisma + Dockerfile)
│   └── web/                      # Next.js 16 pure frontend client (TanStack Query + rewrites + Dockerfile + vercel.json)
├── packages/
│   └── shared/                   # Zod v4 schemas, inferred TS types, domain constants
├── e2e/                          # Full-stack Playwright browser E2E suite (Chromium default)
├── docker-compose.yml            # Local PostgreSQL 17 dev container (T004)
├── docker-compose.prod.yml       # Production stack orchestration (postgres + api + web)
├── render.yaml                   # Render Blueprint for apps/api Docker web service (Free tier)
├── pnpm-workspace.yaml           # Workspace definition (apps/*, packages/*)
├── package.json                  # Root scripts, Node 24 LTS engines, ESLint + Prettier
├── tsconfig.base.json            # Shared ESM TypeScript compiler baseline
├── .nvmrc                        # Pinned Node.js 24 LTS
└── README.md                     # Developer quick-start, scripts, and operational runbook
```

### Workspace Dependency Rules

| Consumer | Allowed Workspace Dependencies | Forbidden Dependencies |
| :--- | :--- | :--- |
| `apps/web` | `packages/shared` | `apps/api` (no direct code or Prisma imports) |
| `apps/api` | `packages/shared` | `apps/web` |
| `packages/shared` | None (Zod v4 + pure TypeScript only) | `apps/web`, `apps/api`, Prisma, NestJS, React, Next.js, Node-only APIs |

---

## 2. Backend Architecture (`apps/api` — NestJS 12 Vertical Slice Architecture)

### Architectural Style
`apps/api` is a **Modular Monolith** organized around four domain modules that map 1-to-1 to the approved PRDs:

| Module | Business Responsibility | Related PRDs |
| :--- | :--- | :--- |
| `auth` | Member self-registration, login/logout, session identity (`HttpOnly` JWT cookies), `Member`/`Librarian` roles | P001 |
| `catalog` | Public book browsing, search (title/author), filtering (category/availability), copy availability tracking | P002 |
| `loans` | Instant borrowing (3-book limit, 1 copy per title, eligibility checks), 14-day Cairo due date, Librarian-only returns | P003, P004 |
| `fines` | Overdue fine calculation (`5 EGP × late_days`), fine listing, Librarian-only `Unpaid → Paid` settlement | P005 |

Inside each domain module, business operations are implemented using **Vertical Slice Architecture (Use-Case Driven)**:
- Each domain module exposes **one thin Controller** (`<module>.controller.ts`) that delegates each endpoint to an isolated **slice** (`*.use-case.ts`) with colocated Vitest unit tests.
- Use-case slices and module facades call **`PrismaService` directly** (no extra Repository abstraction layer), keeping data access concise and strongly typed.
- Input validation happens at the HTTP boundary using **NestJS 12's native Standard Schema support** backed by `packages/shared` Zod v4 schemas (T005).
- Pure domain calculations (e.g., `23:59 Africa/Cairo` due-date computation, late-day counting, fine calculation) live in pure functions under `domain/` tested directly with Vitest without booting NestJS or PostgreSQL.

### Folder Structure (`apps/api`)

```text
apps/api/
├── prisma/
│   ├── schema.prisma             # Declarative DB schema (PostgreSQL 17)
│   ├── migrations/               # Versioned SQL migrations
│   └── seed.ts                   # Seeds initial Librarian account(s) & sample catalog (P001)
├── src/
│   ├── main.ts                   # NestJS bootstrap, cookie parser, CORS, global pipes/filters
│   ├── app.module.ts             # Root module wiring common + domain modules
│   ├── common/                   # Cross-cutting technical infrastructure (NO business rules)
│   │   ├── config/               # Typed env validation (Zod v4)
│   │   ├── health/               # Public GET /api/health readiness endpoint (PostgreSQL SELECT 1)
│   │   ├── prisma/               # PrismaModule & PrismaService (sole DB gateway)
│   │   ├── auth/                 # JwtAuthGuard, RolesGuard, @Roles(), @CurrentUser(), @Public()
│   │   ├── time/                 # Africa/Cairo date helpers using date-fns + @date-fns/tz (T003)
│   │   ├── validation/           # Standard Schema validation pipe config (T005)
│   │   └── errors/               # Machine-readable domain error codes + optional params & HTTP filter (T007)
│   └── modules/
│       ├── auth/
│       │   ├── auth.module.ts
│       │   ├── auth.controller.ts
│       │   ├── services/         # PasswordHasher (argon2id), JwtCookieService
│       │   └── slices/
│       │       ├── register-member/
│       │       │   ├── register-member.use-case.ts
│       │       │   └── register-member.use-case.spec.ts
│       │       ├── login/
│       │       ├── logout/
│       │       └── get-current-user/
│       ├── catalog/
│       │   ├── catalog.module.ts
│       │   ├── catalog.controller.ts
│       │   ├── catalog.facade.ts # Controlled cross-module API (e.g., decrement/increment copy in tx)
│       │   └── slices/
│       │       ├── list-books/
│       │       └── get-book-details/
│       ├── loans/
│       │   ├── loans.module.ts
│       │   ├── loans.controller.ts
│       │   ├── domain/           # Pure rules: due-date (14d 23:59 Cairo), overdue check
│       │   └── slices/
│       │       ├── borrow-book/
│       │       ├── return-book/  # Librarian-only (P004)
│       │       ├── list-my-loans/
│       │       └── list-all-loans/ # Librarian view for processing returns
│       └── fines/
│           ├── fines.module.ts
│           ├── fines.controller.ts
│           ├── fines.facade.ts   # Controlled cross-module API (hasUnpaidFines, recordFine in tx)
│           ├── domain/           # Pure rules: late_days × 5 EGP, no grace period, no cap
│           └── slices/
│               ├── list-my-fines/
│               ├── list-all-fines/ # Librarian view
│               └── pay-fine/       # Librarian-only settlement (P005)
├── test/                         # Integration / E2E tests against PostgreSQL test DB (Vitest)
├── vitest.config.ts
└── package.json
```

### Backend Module Boundaries & Dependency Rules

1. **Public Module Surface:** A domain module may ONLY import another domain module's exported **facade/service** (e.g., `loans` imports `CatalogFacade` and `FinesFacade`). Importing another module's internal `slices/` or `controllers` is forbidden.
2. **No Circular Module Dependencies:** Dependency direction is strictly acyclic:
   - `common` → depends on nothing inside `modules/`.
   - `auth` → depends only on `common`.
   - `catalog` → depends only on `common`.
   - `fines` → depends only on `common`.
   - `loans` → depends on `common`, `catalog` (facade), and `fines` (facade).
3. **Slice Independence:** Slices within the same module do not call each other; shared logic inside a module lives in that module's `domain/` or `services/` folder.
4. **Prisma & Transaction Rules:**
   - All database access goes through `PrismaService` (`common/prisma/`).
   - **Atomic Borrowing (`borrow-book`):** Must execute inside a single `prisma.$transaction(...)` with row-level locking or atomic conditional updates to guarantee under concurrency that:
     - `availableCopies >= 1` before decrementing (no negative inventory),
     - active loans for the member stay `<= 3` (P003),
     - member holds at most 1 active loan of that book title (P003),
     - member has no overdue loans and no `UNPAID` fines (P003, P005).
   - **Atomic Return (`return-book`):** Must execute inside a single `prisma.$transaction(...)` to close the loan (recording return timestamp and Librarian ID), increment `availableCopies`, and create/finalize any overdue fine (`late_days × 5 EGP`).
   - **UTC Storage Rule:** All timestamps written to PostgreSQL are UTC (`timestamptz`); `common/time/` converts to/from `Africa/Cairo` strictly for business rules (P004, P005).
5. **Locale-Agnostic Error Signaling (T007):**
   - `apps/api` must never return hardcoded English UI error prose as the primary user-facing contract. Domain and validation errors emit **machine-readable error codes** (e.g., `LOAN_LIMIT_REACHED`, `BOOK_OUT_OF_STOCK`, `UNPAID_FINES_BLOCKED`, `INVALID_CREDENTIALS`) with optional structured interpolation `params` (e.g., `{ max: 3 }`). `apps/web` resolves these codes to localized English/Arabic copy.

---

## 3. Frontend Architecture (`apps/web` — Next.js 16 Feature-Based Architecture)

### Architectural Style
`apps/web` uses **Feature-Based Architecture** mirroring the four backend domain modules (`auth`, `catalog`, `loans`, `fines`).
- **Next.js App Router (`src/app/`) is a thin routing shell:** route segments (`page.tsx`, `layout.tsx`) compose views from `src/features/*` and must not contain business logic or raw `fetch` calls.
- **Hybrid Rendering & Route Protection:** The public catalog (`P002`) uses a Server Component shell for fast initial load, while interactive search/filtering and authenticated Member/Librarian views (`loans`, `fines`) run as Client Components powered by TanStack Query. Lightweight route guards handle UX redirects, while `apps/api` enforces real authentication and role authorization.
- **Pure API Client (T002):** All mutations and business reads go to `/api/*`, proxied to `apps/api` via Next.js `rewrites` so `HttpOnly` auth cookies remain same-origin. No Next.js Server Actions for core business mutations.
- **i18n & RTL/LTR (`next-intl`, T007):** Cookie-based locale resolution (`NEXT_LOCALE`, defaulting to `en`, supporting `en` LTR and `ar` RTL) with zero URL prefixes. Root Layout sets `<html lang={locale} dir={dir}>` and wraps the tree in `NextIntlClientProvider`, `ThemeProvider`, and Radix `<DirectionProvider dir={dir}>`. UI copy lives in `messages/{en,ar}.json`; dates, relative times, and EGP currency are formatted via `useFormatter()`, and backend/Zod error codes are mapped to localized messages.
- **TanStack Query (React Query):** Each feature defines its own query keys, query hooks, and mutation hooks that invalidate affected caches (e.g., `useBorrowBook` invalidates `catalog` and `loans` queries; `useReturnBook` invalidates `catalog`, `loans`, and `fines`).

### Folder Structure (`apps/web`)

```text
apps/web/
├── next.config.ts                # Configures /api/* -> apps/api rewrites (T002) & next-intl plugin (T007)
├── messages/                     # UI-only i18n dictionaries (T007)
│   ├── en.json                   # Namespaces: common, nav, auth, catalog, loans, fines, errors
│   └── ar.json                   # Arabic translations matching en.json namespaces
├── src/
│   ├── i18n/
│   │   └── request.ts            # next-intl getRequestConfig reading NEXT_LOCALE cookie (default: en)
│   ├── app/                      # Thin Next.js App Router layer (routes & layouts only)
│   │   ├── layout.tsx            # <html lang dir>, ThemeProvider, DirectionProvider, NextIntlClientProvider, QueryProvider
│   │   ├── page.tsx              # Public catalog entry (P002)
│   │   ├── (auth)/               # /login, /register
│   │   ├── (member)/             # /my-loans, /my-fines
│   │   └── (librarian)/          # /librarian/loans (returns), /librarian/fines (settlement)
│   ├── features/                 # Domain-aligned feature modules (mirroring apps/api)
│   │   ├── auth/
│   │   │   ├── api/              # Typed API calls (login, register, logout, me)
│   │   │   ├── hooks/            # useAuth, useLogin, useRegister, useLogout
│   │   │   ├── components/       # LoginForm, RegisterForm, RoleGate
│   │   │   └── index.ts          # Public feature barrel
│   │   ├── catalog/
│   │   │   ├── api/              # listBooks, getBook
│   │   │   ├── hooks/            # useBooks, useBook, catalogKeys
│   │   │   ├── components/       # BookList, BookCard, CatalogFilters
│   │   │   └── index.ts
│   │   ├── loans/
│   │   │   ├── api/              # borrowBook, returnBook, listMyLoans, listAllLoans
│   │   │   ├── hooks/            # useBorrowBook, useReturnBook, useMyLoans, loanKeys
│   │   │   ├── components/       # BorrowButton, ActiveLoansList, LibrarianReturnsTable
│   │   │   └── index.ts
│   │   └── fines/
│   │       ├── api/              # listMyFines, listAllFines, payFine
│   │       ├── hooks/            # useMyFines, usePayFine, fineKeys
│   │       ├── components/       # FinesSummary, LibrarianFinesTable
│   │       └── index.ts
│   └── shared/                   # App-wide non-domain utilities & UI primitives
│       ├── api/                  # Typed fetch wrapper (credentials: 'include', error code parsing)
│       ├── providers/            # QueryClientProvider, ThemeProvider, MotionConfig
│       ├── motion/               # Framer Motion presets & RTL-aware helpers (T006, T007)
│       ├── utils/                # Error-code-to-i18n mapper & Cairo/EGP formatting helpers
│       └── ui/                   # shadcn/ui primitives (ThemeToggle, LanguageToggle, Button, Card, etc.)
└── package.json
```

### Frontend Dependency Rules

1. **`app/` → `features/*` & `shared/`:** Route files may import from feature public barrels (`@/features/<name>`) and `@/shared/*`.
2. **`features/<x>/` → `shared/` & `@mini-library/shared`:** Features depend on `@/shared/*` and `packages/shared` (Zod v4 schemas, types, constants).
3. **Cross-Feature Imports:** Features should avoid coupling to each other's internals. When one feature needs a component or query key from another (e.g., `catalog` rendering `BorrowButton` from `loans`, or `loans` invalidating `catalogKeys`), it must import strictly from that feature's public `index.ts` barrel—never deep internal paths.
4. **`shared/` → `@mini-library/shared` only:** `src/shared/` must never import from `src/features/` or `src/app/`.
5. **No Business-Rule Duplication:** Frontend checks (e.g., disabling a Borrow button when `availableCopies === 0` or `activeLoans === 3`) are UX hints only; `apps/api` remains the single source of truth for enforcement.

---

## 4. Shared Package Architecture (`packages/shared`)

`packages/shared` is the **single source of truth** for Zod v4 validation schemas, inferred TypeScript types (`z.infer`), and domain constants shared by `apps/api` and `apps/web` (T005).

### Folder Structure (`packages/shared`)

```text
packages/shared/
├── src/
│   ├── index.ts                  # Root barrel re-exporting all domains & common
│   ├── common/
│   │   ├── constants.ts          # MAX_CONCURRENT_LOANS=3, LOAN_DURATION_DAYS=14, FINE_PER_DAY_EGP=5, CAIRO_TZ='Africa/Cairo'
│   │   ├── error.schema.ts       # Shared API error envelope ({ code, params?, fieldErrors? }) & error code enum (T007)
│   │   └── pagination.schema.ts  # Shared pagination query/response schemas
│   ├── auth/
│   │   ├── auth.constants.ts     # UserRole ('MEMBER' | 'LIBRARIAN')
│   │   ├── auth.schemas.ts       # RegisterMemberSchema, LoginSchema, UserResponseSchema
│   │   └── index.ts
│   ├── catalog/
│   │   ├── catalog.schemas.ts    # BookFilterQuerySchema, BookResponseSchema
│   │   └── index.ts
│   ├── loans/
│   │   ├── loans.constants.ts    # LoanStatus ('ACTIVE' | 'RETURNED')
│   │   ├── loans.schemas.ts      # BorrowBookSchema, ReturnBookSchema, LoanResponseSchema
│   │   └── index.ts
│   └── fines/
│       ├── fines.constants.ts    # FineStatus ('UNPAID' | 'PAID')
│       ├── fines.schemas.ts      # PayFineSchema, FineResponseSchema
│       └── index.ts
├── dist/                         # Pre-compiled ESM output (.js + .d.ts) generated by tsc
├── tsconfig.json
└── package.json                  # "type": "module", explicit "exports" map
```

### Shared Package Rules
- **100% Runtime-Agnostic:** Only `zod` (v4) and pure TypeScript are allowed. No `node:*`, Prisma, NestJS, React, or Next.js imports.
- **Schema-First Types:** Always export both the Zod schema and its inferred type (`export type LoginInput = z.infer<typeof LoginSchema>`). Never define parallel hand-written interfaces that can drift from schemas.
- **Machine-Readable Validation Codes (T007):** Zod v4 schema error messages in `packages/shared` emit stable error codes (e.g., `VALIDATION_EMAIL_INVALID`, `VALIDATION_PASSWORD_MIN`) rather than hardcoded English prose so `apps/web` can render localized English/Arabic form feedback.
- **Domain Parity:** Every domain folder in `packages/shared/src/` mirrors the exact four domains in `apps/api/src/modules/` and `apps/web/src/features/`.
- **Subpath & Root Exports:** Expose domain subpath exports (`./auth`, `./catalog`, `./loans`, `./fines`, `./common`) alongside the root `.` barrel in `package.json` `"exports"` for clean imports and tree-shaking.

---

## 5. Open Questions

None.

---

## 6. Closed Questions (Decisions)

### AQ1 — Controller Granularity in Backend Vertical Slices
- **Decision:** Use **one thin Controller per domain module** delegating to self-contained `*.use-case.ts` slices.
- **Status:** Closed

### AQ2 — Cross-Module Data & Transaction Ownership (`loans` ↔ `catalog` / `fines`)
- **Decision:** Use **lightweight exported module facades (`CatalogFacade`, `FinesFacade`) accepting an optional Prisma `tx` client**, so `loans` coordinates the ACID transaction while `catalog` and `fines` retain exclusive write ownership of `Book` and `Fine` tables.
- **Status:** Closed

### AQ3 — Data Access Layer in `apps/api` (Direct Prisma vs. Repository Pattern)
- **Decision:** Call **`PrismaService` directly** inside use cases and facades; keep pure business rules in `domain/` for fast Vitest unit tests and cover transactional slices with Vitest integration tests against PostgreSQL.
- **Status:** Closed

### AQ4 — Frontend Rendering & Route Protection Strategy (`apps/web`)
- **Decision:** Use a **hybrid rendering approach** (Server Component shell for initial public catalog load + Client Components with TanStack Query for interactive filtering and Member/Librarian views), with lightweight UX route guards while `apps/api` remains the security authority.
- **Status:** Closed

### AQ5 — `packages/shared` Export Strategy
- **Decision:** Expose **domain subpath exports (`./auth`, `./catalog`, `./loans`, `./fines`, `./common`) plus a root `.` barrel** in `package.json` `"exports"`.
- **Status:** Closed
