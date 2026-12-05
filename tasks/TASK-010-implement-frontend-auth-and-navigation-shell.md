# TASK-010: Implement Frontend `auth` Feature & App Navigation Shell (`/login`, `/register`, `RoleGate`)

## Metadata

- **ID:** `TASK-010`
- **Status:** Ready
- **Area:** Frontend
- **Related PRDs:** P001
- **Related TDRs:** T002, T005, T006, T007
- **Dependencies:** TASK-005, TASK-009

## What

- **Problem / Goal:** Implement the `auth` frontend feature module (`apps/web/src/features/auth/`) and the role-aware top navigation shell so Guests can register as Members or sign in (Member/Librarian), authenticated users see role-appropriate navigation and can sign out, and Member/Librarian routes have a reusable `RoleGate` UX guard.
- **Scope (In):**
  - `apps/web/src/features/auth/api/`:
    - Typed API wrappers using `apiFetch` and `@mini-library/shared/auth` types:
      - `getCurrentUser()` -> `GET /api/auth/me` (returns `User | null`, treating `401 UNAUTHENTICATED` / `TOKEN_EXPIRED` as signed-out `null`).
      - `login(input)` -> `POST /api/auth/login` (`LoginInput` -> `UserResponse`).
      - `registerMember(input)` -> `POST /api/auth/register` (`RegisterMemberInput` -> `UserResponse`).
      - `logout()` -> `POST /api/auth/logout` (`204 No Content`).
  - `apps/web/src/features/auth/hooks/`:
    - `authKeys` query key factory (`['auth', 'me']`).
    - `useAuth()` query hook exposing `{ user, isLoading, isAuthenticated, isMember, isLibrarian }`.
    - `useLogin()`, `useRegister()`, `useLogout()` TanStack Query mutation hooks that update `authKeys.me` cache and invalidate/clear user-scoped queries cleanly on login, registration, and logout.
  - `apps/web/src/features/auth/components/`:
    - `LoginForm`: Client-side validation with `LoginSchema` (`@mini-library/shared/auth`), localized inline field errors (`VALIDATION_*`) and API error banner (`INVALID_CREDENTIALS`), loading submit state, and role-aware redirect after sign-in (`LIBRARIAN` -> `/librarian/loans`, `MEMBER` -> `/`, or safe internal `next` query param).
    - `RegisterForm`: Client-side validation with `RegisterMemberSchema` (`@mini-library/shared/auth`) for `fullName`, `email`, and `password`, localized field errors and API error banner (`EMAIL_ALREADY_EXISTS`), auto-authenticated redirect to `/` as `MEMBER`.
    - `RoleGate`: Lightweight client UX route guard accepting `allowedRoles?: UserRole[]` (and optional `redirectTo`), rendering a clean skeleton while `useAuth()` resolves, redirecting unauthenticated visitors to `/login?next=<pathname>` and wrong-role users to their role home (`/` for `MEMBER`, `/librarian/loans` for `LIBRARIAN`), while `apps/api` remains the security authority.
    - `AppHeader` / navigation shell: `1280px` (`container-site`) top bar on `bg-surface` with `1px` bottom `border-border-card`, Mini Library brand mark with subtle Purple-to-Salmon accent, role-aware links:
      - **Guest:** Catalog (`/`), Sign In (`/login`), Register (`/register`).
      - **Member:** Catalog (`/`), My Loans (`/my-loans`), My Fines (`/my-fines`), user badge/name + Sign Out pill button.
      - **Librarian:** Catalog (`/`), Returns (`/librarian/loans`), Fines (`/librarian/fines`), user badge/name + Sign Out pill button.
      - Side-by-side `LanguageToggle` (`AR`/`EN`) and `ThemeToggle` in the header, plus an RTL-aware mobile navigation `Sheet` drawer (`createDrawerSlideInlineEnd`) with directional icons mirrored via `rtl:rotate-180`.
  - Public barrel `apps/web/src/features/auth/index.ts` exporting only the public hooks, query keys, and components.
  - Thin Next.js App Router pages:
    - `apps/web/src/app/(auth)/login/page.tsx` composing `LoginForm` inside a `20px` Feature Card.
    - `apps/web/src/app/(auth)/register/page.tsx` composing `RegisterForm` inside a `20px` Feature Card.
    - Wire `AppHeader` into `apps/web/src/app/layout.tsx`.
  - Complete EN/AR copy in `apps/web/messages/{en,ar}.json` under `auth` and `nav`.
  - Unit tests (Vitest) for `auth` API/redirect helpers and Zod client-side form validation error mapping.
- **Out of Scope:**
  - Social OAuth login, email verification, or password reset flows (out of scope per P001).
  - Librarian self-registration (explicitly forbidden per P001; registration creates `MEMBER` accounts only).
  - Public catalog UI (`TASK-011`) and Member/Librarian loan & fine pages (subsequent tasks).
- **Acceptance Criteria:**
  - [ ] `/register` validates `fullName`, `email`, and `password` with `RegisterMemberSchema`, calls `POST /api/auth/register`, displays localized field/domain errors (e.g., `EMAIL_ALREADY_EXISTS`), updates `useAuth` cache, and redirects to `/`.
  - [ ] `/login` validates `email` and `password` with `LoginSchema`, calls `POST /api/auth/login`, displays localized `INVALID_CREDENTIALS` errors on failure, updates `useAuth` cache, and redirects `MEMBER` to `/` and `LIBRARIAN` to `/librarian/loans` (or safe internal `next` path).
  - [ ] `POST /api/auth/logout` clears the session cookie, resets `useAuth` state to signed-out, and clears user-scoped query caches.
  - [ ] `AppHeader` renders role-aware links for Guest, Member, and Librarian alongside `LanguageToggle` and `ThemeToggle`, with an RTL-aware mobile `Sheet` menu and CSS logical properties only.
  - [ ] `RoleGate` handles loading, unauthenticated redirect to `/login`, and wrong-role redirect without duplicating backend security logic.
  - [ ] All UI copy, labels, buttons, and validation/domain errors render cleanly in both English (LTR) and Arabic (RTL) and in both Dark and Light modes.
  - [ ] `src/app/(auth)/*` route files remain thin shells importing strictly from `@/features/auth` and `@/shared/*`.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[P001](../PRDs/P001-member-registration-and-login.md) defines Member self-registration, Member/Librarian login, and role-based access, and [Engineering/architecture.md](../Engineering/architecture.md) Section 3 requires `useAuth` and `RoleGate` before building authenticated Member/Librarian interactions (`catalog` borrow hints, `loans`, and `fines`).

## How

1. Create `apps/web/src/features/auth/api/auth-api.ts` implementing `getCurrentUser`, `login`, `registerMember`, and `logout` via `apiFetch` (catching `401` in `getCurrentUser` to return `null`).
2. Create `apps/web/src/features/auth/hooks/` (`auth-keys.ts`, `use-auth.ts`, `use-login.ts`, `use-register.ts`, `use-logout.ts`) using TanStack Query with cache updates on auth state transitions.
3. Implement `apps/web/src/features/auth/components/login-form.tsx` and `register-form.tsx` using `LoginSchema` and `RegisterMemberSchema` from `@mini-library/shared/auth`, `shared/ui` (`Card` `feature` variant, `Input`, `Label`, `Button`), and `shared/utils/error-i18n` for localized error display.
4. Implement `apps/web/src/features/auth/components/role-gate.tsx` and safe redirect path helper (`resolvePostAuthRedirect`).
5. Implement `apps/web/src/features/auth/components/app-header.tsx` with responsive desktop nav, mobile `Sheet` drawer (`createDrawerSlideInlineEnd`), `LanguageToggle`, `ThemeToggle`, and role-aware links; mount it in `apps/web/src/app/layout.tsx`.
6. Create thin route pages `apps/web/src/app/(auth)/login/page.tsx` and `apps/web/src/app/(auth)/register/page.tsx` and export the public feature API from `apps/web/src/features/auth/index.ts`.
7. Populate `auth` and `nav` namespaces in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, and add Vitest unit tests for auth redirect resolution and form validation error mapping.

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
