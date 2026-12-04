# TASK-005: Implement Backend `auth` Module (`register`, `login`, `logout`, `me`)

## Metadata

- **ID:** `TASK-005`
- **Status:** Ready
- **Area:** Backend
- **Related PRDs:** P001
- **Related TDRs:** T003, T004, T005, T007
- **Dependencies:** TASK-004

## What

- **Problem / Goal:** Implement the `auth` domain module in `apps/api` using Vertical Slice Architecture to support public Member self-registration, Member/Librarian login, logout, and current-user session retrieval backed by `argon2id` password hashing and `HttpOnly` JWT cookies.
- **Scope (In):**
  - `apps/api/src/modules/auth/services/`:
    - `PasswordHasher` using `argon2` (`argon2id`).
    - `JwtCookieService` signing `HS256` JWTs (`{ sub: userId, role }`, `7d` expiration) and setting/clearing the `ml_access_token` cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` driven by env config, `Max-Age=0` on logout).
  - `apps/api/src/modules/auth/slices/`:
    - `register-member/` (`POST /api/auth/register`, `@Public()`): validates `{ fullName, email, password }` via `RegisterMemberSchema`, normalizes `email` to lowercase, rejects duplicate emails with `409 EMAIL_ALREADY_EXISTS`, creates user with `role = MEMBER` (never `LIBRARIAN`), sets `ml_access_token` cookie, and returns `201 { user }`.
    - `login/` (`POST /api/auth/login`, `@Public()`): validates `{ email, password }` via `LoginSchema`, normalizes `email` to lowercase, verifies `argon2id` hash, rejects missing user or wrong password with `401 INVALID_CREDENTIALS`, sets `ml_access_token` cookie (`MEMBER` or `LIBRARIAN`), and returns `200 { user }`.
    - `logout/` (`POST /api/auth/logout`, authenticated): clears `ml_access_token` cookie (`Max-Age=0`) and returns `204 No Content`.
    - `get-current-user/` (`GET /api/auth/me`, authenticated): loads the current user by `sub` and returns `200 { user: { id, fullName, email, role, createdAt } }` (never exposing `passwordHash`).
  - Thin `auth.controller.ts` delegating each route to its slice and `auth.module.ts` wired into `AppModule`.
  - Colocated Vitest unit tests for each slice/service and Vitest integration tests against the PostgreSQL test DB covering all 4 endpoints and error cases.
- **Out of Scope:**
  - Email verification, OAuth/social login, password reset, or Librarian self-registration (out of scope per P001).
  - Frontend login/register pages and hooks (separate frontend task).
- **Acceptance Criteria:**
  - [ ] `POST /api/auth/register` creates a `MEMBER` user with normalized lowercase email and `argon2id` hash, sets `ml_access_token` cookie, returns `201 { user }` without `passwordHash`, and returns `409 EMAIL_ALREADY_EXISTS` on duplicate email (case-insensitive).
  - [ ] `POST /api/auth/login` authenticates both `MEMBER` and seeded `LIBRARIAN` accounts, sets `ml_access_token` cookie, returns `200 { user }`, and returns `401 INVALID_CREDENTIALS` on wrong email or password.
  - [ ] `POST /api/auth/logout` requires authentication, clears `ml_access_token` (`Max-Age=0`), and returns `204 No Content`.
  - [ ] `GET /api/auth/me` returns `200 { user: { id, fullName, email, role, createdAt } }` for valid sessions and `401 UNAUTHENTICATED` / `TOKEN_EXPIRED` otherwise.
  - [ ] `ml_access_token` cookie flags strictly match `Engineering/api-contracts.md` Section 2 (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` per env, `7d` max-age).
  - [ ] Lint, typecheck, and all Vitest unit + integration tests for `apps/api` pass.

## Why

[P001](../PRDs/P001-member-registration-and-login.md) defines Member self-registration and Member/Librarian authentication as the entry point for all authenticated workflows (borrowing, returns, and fine settlement). Implementing `auth` first establishes real session cookies and role enforcement for all remaining backend modules.

## How

1. Create `apps/api/src/modules/auth/services/password-hasher.service.ts` (`argon2id` hash + verify) and `jwt-cookie.service.ts` (sign/verify token and attach/clear `ml_access_token` response cookie per `Engineering/api-contracts.md` Section 2).
2. Implement the four vertical slices under `apps/api/src/modules/auth/slices/`:
   - `register-member/register-member.use-case.ts` (handle Prisma `P2002` unique violation cleanly as `409 EMAIL_ALREADY_EXISTS` in addition to normalized email lookup)
   - `login/login.use-case.ts`
   - `logout/logout.use-case.ts`
   - `get-current-user/get-current-user.use-case.ts`
3. Create thin `auth.controller.ts` using `@mini-library/shared` schemas (`RegisterMemberSchema`, `LoginSchema`) with `@Public()` on register/login and `@CurrentUser()` on logout/me.
4. Register `AuthModule` in `apps/api/src/app.module.ts`.
5. Write colocated Vitest unit tests (`*.spec.ts`) for each use case and `apps/api/test/auth.e2e-spec.ts` integration tests verifying registration, duplicate email `409`, Member & Librarian login, cookie attributes, `/api/auth/me`, logout cookie clearing, and `401` responses.

### Verification

- Run `pnpm --filter @mini-library/api lint`.
- Run `pnpm --filter @mini-library/api typecheck`.
- Run `pnpm --filter @mini-library/api test` (unit + auth integration tests against PostgreSQL test DB).

## Impacted Docs/Contracts

- **`Engineering/architecture.md`:** No change
- **`Engineering/database.md`:** No change
- **`Engineering/api-contracts.md`:** No change
- **`Engineering/design-system/`:** N/A
- **`PRDs/`:** No change
- **`TDRs/`:** No change

## Open Questions

None.
