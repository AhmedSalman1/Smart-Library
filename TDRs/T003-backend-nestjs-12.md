# T003 — Backend Framework (NestJS 12 REST API with Native ESM & Vitest)

- **ID:** T003
- **Status:** Approved
- **Dependencies:** T001, T004, T005
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

The Mini Library has strict, stateful business rules that must be enforced reliably on the server:
- Role-based access control separating **Member** and **Librarian** capabilities, with public self-registration restricted to Members only (P001).
- Atomic borrowing rules: availability check (`Available Copies >= 1`), max 3 concurrent active loans, max 1 active copy per book title, and blocking members with any overdue loan or unpaid fine (P003).
- Fixed 14-calendar-day loan duration due at `23:59 Africa/Cairo`, with Librarian-only return confirmation (P004).
- Deterministic overdue fine calculation (`5 EGP × late_days`, no grace period, no cap) and Librarian-only payment settlement (P005).

We need a structured, strongly typed backend framework that cleanly separates concerns, supports native ESM across the monorepo (T001), and provides fast, modern testing.

## Decision

Use **NestJS 12 (latest)** with **native ESM** and **Vitest** inside `apps/api` as the standalone backend REST API responsible for:
- All business logic and domain invariants (P001–P005).
- Authentication and role-based authorization (`Member` vs. `Librarian`).
- Request/response validation using NestJS 12's native Standard Schema support (T005).
- Database access and transactional consistency via Prisma (T004).
- Unit and integration testing using **Vitest** (replacing Jest for native ESM speed and simplicity).

Additional confirmed backend stack choices:
- **Authentication Strategy:** **JWT stored in `HttpOnly`, `SameSite=Lax` cookies** (carrying user ID and role, verified by NestJS Guards), keeping `apps/api` stateless without requiring Redis.
- **Password Hashing:** **`argon2` (`argon2id`)** for hashing Member and Librarian passwords (P001).
- **Timezone & Date Calculations:** **`date-fns` + `@date-fns/tz`** to accurately compute `23:59 Africa/Cairo` due dates (P004) and late calendar days (P005), including Egypt Daylight Saving Time (DST) transitions.

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **Express / Fastify directly** | Minimal structure out of the box; requires manually assembling dependency injection, guards, pipes, exception filters, and conventions that NestJS provides natively. |
| **Hono** | Lightweight and fast, but less opinionated for structured modular backends with role guards, interceptors, and DI. |
| **NestJS 11 (CommonJS + Jest)** | Requires CJS/ESM workarounds when sharing ESM packages (`packages/shared`) and lacks NestJS 12's native ESM and Standard Schema validation support. |
| **Bearer JWT in `localStorage` / `Authorization` header** | Exposes tokens to XSS attacks in the browser compared to `HttpOnly` cookies. |
| **`bcrypt` for password hashing** | Solid legacy option, but `argon2id` is the current OWASP top recommendation with better resistance against GPU/ASIC cracking. |
| **Manual `Intl.DateTimeFormat` date math** | Error-prone around Egypt DST transitions when calculating exact `23:59 Africa/Cairo` cutoffs and late calendar day boundaries. |

## Consequences

### Positive
- Opinionated modular architecture (Guards, Pipes, Interceptors, Exception Filters, DI) maps cleanly to role-based access (`Member` / `Librarian`) and domain rules.
- Native ESM in NestJS 12 aligns with T001 and eliminates CommonJS compilation mismatches with `packages/shared`.
- Vitest provides fast, zero-friction ESM test execution for critical business logic (concurrent limits, Cairo timezone cutoffs, and fine calculations).
- `HttpOnly`, `SameSite=Lax` JWT cookies + `argon2id` + `@date-fns/tz` provide a secure, stateless, DST-safe backend foundation.

### Trade-offs & Constraints
- Higher conceptual and boilerplate footprint than a minimal micro-framework like Express or Hono.
- NestJS 12 is a major release; third-party NestJS ecosystem packages must be verified for NestJS 12 and native ESM compatibility before adoption.
- Stateless JWT cookies cannot be revoked instantaneously before expiration without introducing a token blocklist/version check in the future if needed.

## Open Questions

None.

## Closed Questions (Decisions)

### Q3.1 — Authentication & Session Strategy
- **Decision:** Use **JWT stored in `HttpOnly`, `SameSite=Lax` cookies**, verified by NestJS Guards for `Member` and `Librarian` roles.
- **Status:** Closed

### Q3.2 — Password Hashing Library
- **Decision:** Use **`argon2` (`argon2id`)** for password hashing.
- **Status:** Closed

### Q3.3 — Timezone & Date Calculation Library (`Africa/Cairo`)
- **Decision:** Use **`date-fns` + `@date-fns/tz`** for all `Africa/Cairo` due-date and late-day calculations.
- **Status:** Closed
