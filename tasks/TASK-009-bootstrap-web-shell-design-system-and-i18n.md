# TASK-009: Bootstrap `apps/web` Next.js 16 Shell, Design System, i18n/RTL & API Client

## Metadata

- **ID:** `TASK-009`
- **Status:** Ready
- **Area:** Frontend
- **Related PRDs:** P001, P002, P003, P004, P005
- **Related TDRs:** T001, T002, T005, T006, T007
- **Dependencies:** TASK-001, TASK-002, TASK-004

## What

- **Problem / Goal:** Scaffold `apps/web` (`@mini-library/web`) as a Next.js 16 App Router pure frontend client inside the pnpm monorepo with `/api/*` rewrite proxying to `apps/api`, Tailwind CSS v4 dual-theme design tokens, `next-intl` cookie-based EN/AR (LTR/RTL) internationalization, Framer Motion presets, core `shadcn/ui` primitives, and the shared typed `fetch` API client.
- **Scope (In):**
  - Workspace package `apps/web` (`@mini-library/web`) wired to `@mini-library/shared` (`workspace:*`) with TypeScript extending `tsconfig.base.json`, ESLint, and Vitest configuration (`apps/web/vitest.config.ts`) for unit testing pure frontend utilities.
  - `apps/web/next.config.ts`:
    - `/api/:path*` rewrite proxy targeting `API_BASE_URL` (defaulting to `http://localhost:3001`) so `HttpOnly` auth cookies remain same-origin (T002).
    - `next-intl` plugin (`createNextIntlPlugin`) wired to `apps/web/src/i18n/request.ts` (T007).
  - Internationalization & RTL/LTR (`T007`):
    - `apps/web/src/i18n/request.ts` reading the `NEXT_LOCALE` cookie (`en` default LTR, `ar` RTL) with zero URL prefixes.
    - `apps/web/messages/en.json` and `apps/web/messages/ar.json` containing complete translations for `common`, `nav`, and `errors` (mapping every machine-readable error code in `Engineering/api-contracts.md` Section 4 with interpolation placeholders such as `{max}` and `{min}`), plus initial namespace keys for `auth`, `catalog`, `loans`, and `fines`.
  - Design System & Root Layout (`T006`, `T007`, `Engineering/design-system/`):
    - `apps/web/src/app/globals.css` applying `Engineering/design-system/tokens.css` verbatim (Tailwind CSS v4 `@import "tailwindcss"`, `@custom-variant dark`, `@theme`, `:root` Light & `.dark` Dark semantic variables, Arabic typography binding, and `.text-gradient-signature`, `.bg-gradient-signature`, `.bg-ambient-glow`, `.container-site` utilities).
    - `apps/web/src/app/layout.tsx` loading `Inter` (600), `Montserrat` (400), and `IBM Plex Sans Arabic` (400, 600) via `next/font/google`, rendering `<html lang={locale} dir={dir} suppressHydrationWarning>`, and composing `apps/web/src/shared/providers/` (`ThemeProvider` via `next-themes` with `attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}`; Radix `<DirectionProvider dir={dir}>`; `NextIntlClientProvider`; TanStack `QueryClientProvider`; and Framer Motion `<MotionConfig reducedMotion="user">`).
  - `apps/web/src/shared/api/`:
    - Typed `apiFetch` client using `credentials: 'include'`, JSON request/response handling, `204 No Content` support, and typed `ApiError` parsing via `ApiErrorResponseSchema` from `@mini-library/shared/common` (falling back safely to `INTERNAL_SERVER_ERROR` on non-JSON or network failures).
  - `apps/web/src/shared/utils/`:
    - `cn` class-merge helper (`clsx` + `tailwind-merge`).
    - Error-code-to-i18n mapper resolving `ErrorCode`, `params`, and `fieldErrors` (plus Zod v4 issue codes) to `errors.<code>` translation keys.
    - `Africa/Cairo` date/time and EGP currency formatting helpers built on `next-intl` (`useFormatter()` / `Intl`).
  - `apps/web/src/shared/motion/`:
    - Presets from `Engineering/design-system/motion.md` (`MOTION_EASE`, `MOTION_DURATION`, `fadeUpSection`, `staggerContainer`, `buttonTap`, `cardHover`, `backdropFade`, `dialogSurface`, `getDirMultiplier`, `createDrawerSlideInlineEnd`) and reusable `"use client"` wrappers (`RevealSection`, `MotionCard`).
  - `apps/web/src/shared/ui/`:
    - Core `shadcn/ui` primitives styled strictly with semantic tokens, `1px` flat borders, and CSS logical properties (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`): `Button` (`primary`, `secondary`, `ghost`, `accent`, `destructive`, `rounded-[50px]`), `Card` (`feature` `20px` and `content` `10px` variants), `Input`, `Label`, `Badge` (`success`, `warning`, `destructive`, `neutral` pills), `Dialog`, `Sheet`, `Select`, `Skeleton`, `ThemeToggle`, and `LanguageToggle`.
  - Minimal placeholder `apps/web/src/app/page.tsx` rendering cleanly inside the root shell until `TASK-011` builds the public catalog view.
  - Vitest unit tests for `shared/api/` (`apiFetch` error parsing and `204` handling), `shared/utils/` (error-code mapping and `messages/en.json` vs `messages/ar.json` key parity across all `ERROR_CODES`), and `shared/motion/` (`getDirMultiplier` / `createDrawerSlideInlineEnd`).
- **Out of Scope:**
  - Domain feature modules (`auth`, `catalog`, `loans`, `fines`) and their pages/hooks (starting in `TASK-010`).
  - App navigation bar with role-aware links (handled in `TASK-010` alongside `useAuth`).
  - Next.js Server Actions or direct Prisma/database access (explicitly forbidden by T002).
- **Acceptance Criteria:**
  - [ ] `apps/web` is registered in the pnpm workspace, imports `@mini-library/shared`, and configures `/api/:path*` rewrites in `next.config.ts`.
  - [ ] Root layout renders `<html lang={locale} dir={dir} suppressHydrationWarning>` from the `NEXT_LOCALE` cookie (`en` LTR default, `ar` RTL) with `Inter`, `Montserrat`, and `IBM Plex Sans Arabic` fonts loaded via `next/font/google`.
  - [ ] `ThemeProvider` (`defaultTheme="dark"`, `enableSystem={false}`, `attribute="class"`), Radix `DirectionProvider`, `NextIntlClientProvider`, TanStack `QueryClientProvider`, and Framer Motion `MotionConfig` (`reducedMotion="user"`) are wired cleanly in `src/shared/providers/`.
  - [ ] `globals.css` matches `Engineering/design-system/tokens.css`, and all `src/shared/ui/` primitives use semantic tokens and CSS logical properties with zero hardcoded hex values and zero physical `left`/`right`/`ml-*`/`mr-*`/`pl-*`/`pr-*`/`text-left`/`text-right` classes.
  - [ ] `ThemeToggle` and `LanguageToggle` match `Engineering/design-system/components.md` Section 2 (flat `1px`-bordered `50px` pills, hydration-safe icon rendering, cookie update + `router.refresh()`).
  - [ ] `apiFetch` sends `credentials: 'include'`, handles `204`, and parses error responses into typed `ApiError` objects validated against `ApiErrorResponseSchema`.
  - [ ] `messages/en.json` and `messages/ar.json` contain matching keys for every code in `ERROR_CODES` (`@mini-library/shared/common`).
  - [ ] `src/shared/` contains zero imports from `src/features/` or `src/app/`.
  - [ ] Lint, typecheck, and Vitest unit tests for `apps/web` all pass.

## Why

[T002](../TDRs/T002-frontend-nextjs-16.md), [T006](../TDRs/T006-ui-styling-components-and-motion.md), [T007](../TDRs/T007-i18n-and-rtl.md), and [Engineering/architecture.md](../Engineering/architecture.md) Section 3 require every frontend feature (`auth`, `catalog`, `loans`, `fines`) to build on a shared, RTL-ready, dual-theme foundation with cookie-based i18n, a same-origin `/api/*` proxy, and a typed API client. Establishing `apps/web/src/shared/` and the root shell first ensures zero retrofitting across subsequent feature tasks.

## How

1. Initialize `apps/web` (`package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `postcss.config.mjs`, `next.config.ts`) with Next.js 16, React 19, Tailwind CSS v4, `@tanstack/react-query`, `next-themes`, `next-intl`, `motion`, `lucide-react`, `@radix-ui/react-direction`, Radix UI primitives (`dialog`, `select`, `label`, `slot`), `clsx`, `tailwind-merge`, `class-variance-authority`, and `@mini-library/shared: workspace:*`.
2. Configure `apps/web/next.config.ts` with `createNextIntlPlugin('./src/i18n/request.ts')` and `rewrites()` proxying `/api/:path*` to `${process.env.API_BASE_URL ?? 'http://localhost:3001'}/api/:path*`.
3. Create `apps/web/src/i18n/request.ts` (reading `NEXT_LOCALE` from `next/headers` `cookies()`, defaulting to `'en'`) and `apps/web/messages/{en,ar}.json` with complete `common`, `nav`, and `errors` entries matching all `ERROR_CODES`.
4. Copy `Engineering/design-system/tokens.css` into `apps/web/src/app/globals.css`.
5. Implement `apps/web/src/shared/providers/app-providers.tsx` (`"use client"`) composing `ThemeProvider`, `DirectionProvider`, `QueryClientProvider`, and `MotionConfig`, and wire it in `apps/web/src/app/layout.tsx` alongside `NextIntlClientProvider` and `next/font/google` font variables.
6. Implement `apps/web/src/shared/api/api-client.ts` (`apiFetch`, `ApiError`) and `apps/web/src/shared/utils/` (`cn.ts`, `error-i18n.ts`, `format.ts`).
7. Implement `apps/web/src/shared/motion/presets.ts` and `"use client"` wrappers (`reveal-section.tsx`, `motion-card.tsx`) following `Engineering/design-system/motion.md`.
8. Implement `apps/web/src/shared/ui/` primitives (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, `badge.tsx`, `dialog.tsx`, `sheet.tsx`, `select.tsx`, `skeleton.tsx`, `theme-toggle.tsx`, `language-toggle.tsx`, and barrel `index.ts`) strictly adhering to `Engineering/design-system/components.md` and CSS logical properties.
9. Add a minimal `apps/web/src/app/page.tsx` shell and write Vitest unit tests covering `apiFetch`, error-code mapping, `en.json`/`ar.json` `ERROR_CODES` parity, and RTL motion helpers.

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
