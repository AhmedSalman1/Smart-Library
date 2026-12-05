# Mini Library — API Contracts & Error Codes Catalog

- **Document:** Engineering / API Contracts
- **Status:** Approved
- **Aligned PRDs:** [P001](../PRDs/P001-member-registration-and-login.md), [P002](../PRDs/P002-catalog-browsing-and-availability.md), [P003](../PRDs/P003-book-borrowing-and-concurrent-limit.md), [P004](../PRDs/P004-loan-duration-and-return.md), [P005](../PRDs/P005-overdue-fines.md)
- **Aligned TDRs & Engineering:** [T002](../TDRs/T002-frontend-nextjs-16.md), [T003](../TDRs/T003-backend-nestjs-12.md), [T005](../TDRs/T005-shared-validation-and-types-zod.md), [T007](../TDRs/T007-i18n-and-rtl.md), [Architecture](./architecture.md), [Database](./database.md)

> **Single Source of Truth:** All request/response schemas and error code enums live in `packages/shared` (Zod v4), are validated natively in `apps/api` (NestJS 12 Standard Schema), and are mapped to localized English/Arabic UI strings in `apps/web/messages/{en,ar}.json`.

---

## 1. Global Conventions & Pagination

- **Base Path:** `/api/*` — proxied same-origin by Next.js `rewrites` from `apps/web` to `apps/api` (T002).
- **Content-Type:** `application/json; charset=utf-8`.
- **Identifiers:** Native PostgreSQL UUIDv7 strings (`uuid`).
- **Timestamps:** ISO-8601 UTC strings (e.g., `2026-12-17T21:59:59.000Z`). `apps/web` formats dates in `Africa/Cairo` and currency (`5 EGP` / `5 ج.م`) via `next-intl`'s `useFormatter()` (T007).
- **Pagination Query Params:** `page` (integer `>= 1`, default `1`), `limit` (integer `1..50`, default `12` for catalog, `20` for loan/fine lists).
- **Standard Paginated Envelope:**

```json
{
  "items": [],
  "meta": {
    "page": 1,
    "limit": 12,
    "totalItems": 42,
    "totalPages": 4
  }
}
```

---

## 2. Auth Cookie & Session Contract

| Property | Specification |
| :--- | :--- |
| **Cookie Name** | `ml_access_token` |
| **Flags** | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` (`true` in production HTTPS; `false` in local HTTP dev) |
| **Token Format** | Signed JWT (`HS256`) carrying `{ sub: userId, role: "MEMBER" | "LIBRARIAN", iat, exp }` |
| **Expiration** | `7d` (cookie `Max-Age` matches JWT `exp`; cleared immediately via `Max-Age=0` on logout) |
| **`401 Unauthorized`** | Missing, malformed, or expired `ml_access_token` cookie (`UNAUTHENTICATED` / `TOKEN_EXPIRED`), or wrong credentials on login (`INVALID_CREDENTIALS`). Frontend treats `401` on protected routes as signed-out and redirects to `/login`. |
| **`403 Forbidden`** | Valid authenticated session, but the user's `role` lacks permission (`FORBIDDEN_ROLE`)—e.g., a `MEMBER` calling Librarian-only return/fine-settlement endpoints, or a `LIBRARIAN` calling Member-only borrow endpoints. |

---

## 3. REST Endpoints

### 3.1 `auth` Module (P001)

| Method | Path | Access | Request (Query / Body) | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Body: `{ fullName, email, password }` | `201`: `{ user }` + sets `ml_access_token` cookie (always `MEMBER`) |
| `POST` | `/api/auth/login` | Public | Body: `{ email, password }` | `200`: `{ user }` + sets `ml_access_token` cookie (`MEMBER` or `LIBRARIAN`) |
| `POST` | `/api/auth/logout` | Authenticated | None | `204 No Content` + clears `ml_access_token` cookie |
| `GET` | `/api/auth/me` | Authenticated | None | `200`: `{ user: { id, fullName, email, role, createdAt } }` |

### 3.2 `catalog` Module (P002)

| Method | Path | Access | Request (Query / Body) | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/books` | Public | Query: `{ q?, category?, availableOnly?, page?, limit? }` | `200`: Paginated `Book[]` (`{ id, title, author, isbn, category, totalCopies, availableCopies }`) |
| `GET` | `/api/books/categories` | Public | None | `200`: `{ categories: string[] }` (distinct sorted categories for filter UI) |
| `GET` | `/api/books/:id` | Public | Param: `id` (UUID) | `200`: `{ book: { id, title, author, isbn, category, totalCopies, availableCopies, createdAt } }` |

### 3.3 `loans` Module (P003, P004)

| Method | Path | Access | Request (Query / Body) | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/loans` | `MEMBER` | Body: `{ bookId }` | `201`: `{ loan }` (atomic checkout: 14-day `dueAt` at 23:59 Cairo, decrements `availableCopies`) |
| `GET` | `/api/loans/me` | `MEMBER` | Query: `{ status?: "ACTIVE" \| "RETURNED", page?, limit? }` | `200`: Paginated `MemberLoan[]` + `summary: { activeCount, maxConcurrentLoans: 3, overdueCount }` |
| `GET` | `/api/loans` | `LIBRARIAN` | Query: `{ status?: "ACTIVE" \| "RETURNED", overdueOnly?, q?, page?, limit? }` | `200`: Paginated `LibrarianLoan[]` (includes `member` & `book` summaries) |
| `POST` | `/api/loans/:id/return` | `LIBRARIAN` | Param: `id` (UUID) | `200`: `{ loan, fine: Fine \| null }` (atomic return: restores copy, finalizes overdue fine if late) |

> **Loan Response Fields:** `{ id, status, borrowedAt, dueAt, returnedAt, returnedByLibrarianId, isOverdue, liveLateDays, liveAccruedFineEgp, book: { id, title, author, category }, fine?: { id, lateDays, amountEgp, status } }`. (`LibrarianLoan` also includes `member: { id, fullName, email }`.)

### 3.4 `fines` Module (P005)

| Method | Path | Access | Request (Query / Body) | Success Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/fines/me` | `MEMBER` | Query: `{ status?: "UNPAID" \| "PAID", page?, limit? }` | `200`: Paginated `MemberFine[]` + `summary: { unpaidCount, totalUnpaidEgp }` |
| `GET` | `/api/fines` | `LIBRARIAN` | Query: `{ status?: "UNPAID" \| "PAID", q?, page?, limit? }` | `200`: Paginated `LibrarianFine[]` (includes `member`, `loan`, and `book` summaries) |
| `POST` | `/api/fines/:id/pay` | `LIBRARIAN` | Param: `id` (UUID) | `200`: `{ fine }` (atomically transitions `UNPAID → PAID` with `paidAt` and `paidByLibrarianId`) |

> **Fine Response Fields:** `{ id, loanId, lateDays, amountEgp, status, paidAt, paidByLibrarianId, createdAt, book: { id, title, author } }`. (`LibrarianFine` also includes `member: { id, fullName, email }`.)

### 3.5 `health` Endpoint (System Readiness — `TASK-015`)

| Method | Path | Access | Request (Query / Body) | Success / Degraded Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | None | `200`: `{ status: "ok", db: "up" }` when PostgreSQL `SELECT 1` succeeds; `503 Service Unavailable`: `{ status: "degraded", db: "down" }` when PostgreSQL is unreachable |

---

## 4. Unified Error Codes Catalog

### Standard Error Response Envelope
`apps/api` never returns hardcoded English UI prose as the contract. Every non-2xx response uses this envelope (defined in `packages/shared/src/common/error.schema.ts`):

```json
{
  "error": {
    "code": "LOAN_LIMIT_REACHED",
    "params": { "max": 3 },
    "fieldErrors": {
      "email": [{ "code": "VALIDATION_EMAIL_INVALID" }]
    }
  }
}
```
- `code`: Required machine-readable enum string mapped in `apps/web/messages/{en,ar}.json` under `errors.<code>`.
- `params`: Optional interpolation values (e.g., `{ max: 3 }`, `{ min: 8 }`).
- `fieldErrors`: Optional per-field validation codes emitted on `400 VALIDATION_ERROR`.

### Machine-Readable Error Codes Table

| Domain | Error Code | HTTP Status | Optional `params` | Trigger / Business Rule |
| :--- | :--- | :---: | :--- | :--- |
| **Auth** | `INVALID_CREDENTIALS` | `401` | — | Wrong email or password on login (P001) |
| **Auth** | `UNAUTHENTICATED` | `401` | — | Missing or invalid `ml_access_token` cookie |
| **Auth** | `TOKEN_EXPIRED` | `401` | — | Expired JWT in `ml_access_token` cookie |
| **Auth** | `FORBIDDEN_ROLE` | `403` | `{ requiredRole }` | Authenticated user lacks required `MEMBER` or `LIBRARIAN` role (P001, P004, P005) |
| **Auth** | `EMAIL_ALREADY_EXISTS` | `409` | — | Email already registered during member self-registration (P001) |
| **Catalog** | `BOOK_NOT_FOUND` | `404` | — | Book UUID does not exist (P002, P003) |
| **Catalog** | `BOOK_OUT_OF_STOCK` | `409` | — | `availableCopies < 1` at atomic checkout time (P002, P003) |
| **Loans** | `LOAN_NOT_FOUND` | `404` | — | Loan UUID does not exist (P004) |
| **Loans** | `LOAN_LIMIT_REACHED` | `409` | `{ max: 3 }` | Member already holds 3 concurrent active loans (P003) |
| **Loans** | `DUPLICATE_ACTIVE_LOAN` | `409` | — | Member already has an active loan for this book title (P003) |
| **Loans** | `OVERDUE_LOANS_BLOCKED` | `409` | — | Member has at least one active overdue loan (P003, P004) |
| **Loans** | `UNPAID_FINES_BLOCKED` | `409` | — | Member has at least one `UNPAID` fine (P003, P005) |
| **Loans** | `LOAN_ALREADY_RETURNED` | `409` | — | Attempt to return a loan whose status is already `RETURNED` (P004) |
| **Fines** | `FINE_NOT_FOUND` | `404` | — | Fine UUID does not exist (P005) |
| **Fines** | `FINE_ALREADY_PAID` | `409` | — | Attempt to settle a fine whose status is already `PAID` (P005) |
| **Validation** | `VALIDATION_ERROR` | `400` | — | Top-level envelope code when `fieldErrors` contains Zod v4 validation failures |
| **Validation** | `VALIDATION_REQUIRED` | `400` | — | Required field missing or empty |
| **Validation** | `VALIDATION_EMAIL_INVALID` | `400` | — | Malformed email address |
| **Validation** | `VALIDATION_PASSWORD_MIN` | `400` | `{ min: 8 }` | Password shorter than minimum length |
| **Validation** | `VALIDATION_MIN_LENGTH` | `400` | `{ min }` | String shorter than schema minimum |
| **Validation** | `VALIDATION_MAX_LENGTH` | `400` | `{ max }` | String exceeds schema maximum |
| **Validation** | `VALIDATION_UUID_INVALID` | `400` | — | Route param or body ID is not a valid UUID |
| **System** | `INTERNAL_SERVER_ERROR` | `500` | — | Unexpected unhandled server error |
