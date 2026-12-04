# T007 — Internationalization (i18n) & RTL/LTR Support (`next-intl` Cookie-Based Mode)

- **ID:** T007
- **Status:** Approved
- **Dependencies:** T001, T002, T005, T006
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

The Mini Library serves Egyptian library members and librarians (using Cairo time `Africa/Cairo` and Egyptian Pounds `EGP` per P004 and P005), making full **English (LTR)** and **Arabic (RTL)** UI support essential from day one. Retrofitting i18n, RTL layout mirroring, and localized error handling after building screens is error-prone and expensive.

At the same time, we want clean, prefix-free URLs (`/`, `/my-loans`, `/my-fines`, `/librarian/loans`, `/librarian/fines`), zero SSR hydration flash when switching languages, and a clean separation between UI translations (frontend) and domain error signaling (backend + shared validation).

## Decision

Adopt full **English (`en`, LTR — default)** and **Arabic (`ar`, RTL)** UI internationalization from day one across `apps/web`, `apps/api`, and `packages/shared`:

1. **i18n Library & Routing Mode (`apps/web`):**
   - Use **`next-intl`** in **cookie-based mode (no URL locale prefixes such as `/en` or `/ar`)** so application routes remain clean (`/`, `/my-loans`, `/my-fines`, `/librarian/loans`, `/librarian/fines`).
   - Supported locales: **`en`** (LTR, default) and **`ar`** (RTL).
   - Persist the active locale in a cookie (`NEXT_LOCALE`). Read it server-side in `next-intl`'s `getRequestConfig` and the Next.js Root Layout to render `<html lang={locale} dir={dir}>` with zero hydration flash.
   - Switch languages instantly by updating the `NEXT_LOCALE` cookie and calling `router.refresh()`.

2. **Translation Dictionaries & Formatting (`apps/web`):**
   - Store message dictionaries in `apps/web/messages/en.json` and `apps/web/messages/ar.json`, organized by domain/feature namespaces: `common`, `nav`, `auth`, `catalog`, `loans`, `fines`, and `errors`.
   - Format dates (in `Africa/Cairo`), relative times, and EGP currency (`5 EGP` / `5 ج.م`) via `next-intl`'s `useFormatter()` (`Intl.DateTimeFormat` / `Intl.NumberFormat`).

3. **Translation Scope (Strictly UI-Only):**
   - Scope is **UI-only**: all navigation, labels, buttons, statuses, badges, empty states, form validation messages, and domain error messages are translated into English and Arabic.
   - Catalog content (book titles, authors, descriptions, categories) remains **single-field UTF-8** as entered by the librarian; no bilingual database columns are added (preserving [Engineering/database.md](../Engineering/database.md) as-is).

4. **Machine-Readable Error Codes (`apps/api` & `packages/shared`):**
   - `apps/api` (NestJS 12) and `packages/shared` (Zod v4) emit **machine-readable error codes** (e.g., `LOAN_LIMIT_REACHED`, `BOOK_OUT_OF_STOCK`, `UNPAID_FINES_BLOCKED`, `INVALID_CREDENTIALS`) plus optional interpolation `params` (e.g., `{ max: 3 }`) rather than hardcoded English UI strings.
   - `apps/web` maps those error codes to localized copy from `messages/{en,ar}.json`.

5. **Arabic Typography & RTL/LTR Engineering (`apps/web`):**
   - Load **`IBM Plex Sans Arabic`** via `next/font/google` alongside `Inter` and `Montserrat`, bound to `:lang(ar)` / `[dir="rtl"]` in `tokens.css`.
   - Enforce **CSS Logical Properties** everywhere in Tailwind CSS v4 (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`) instead of physical `left`/`right` utilities.
   - Wrap the app in Radix UI's `<DirectionProvider dir={dir}>` so all `shadcn/ui` primitives (`Dialog`, `DropdownMenu`, `Select`, `Sheet`, `Tooltip`) behave natively in RTL.
   - Mirror directional `lucide-react` icons (e.g., `ArrowRight`, `ChevronRight`) using `rtl:rotate-180`, and flip horizontal Framer Motion offsets based on `dir`.

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **URL-prefixed locale routing (`/en/...`, `/ar/...`)** | Adds route segment boilerplate (`[locale]/...`) and URL noise for a web app where SEO per-language URLs are not a requirement. |
| **Client-only i18n (`react-i18next` in browser state)** | Causes initial SSR/hydration language flash and cannot set `<html lang dir>` cleanly on the server. |
| **Bilingual database columns (`title_en`, `title_ar`, etc.)** | Out of scope for current PRDs (`P002`); complicates catalog ingestion when books themselves are single-language titles. |
| **Backend-translated error strings (`Accept-Language` in NestJS)** | Duplicates translation dictionaries across `apps/api` and `apps/web`; machine-readable error codes keep `apps/api` locale-agnostic and let `apps/web` own all UI copy. |

## Consequences

### Positive
- Clean, stable URLs with full SSR rendering and zero RTL/LTR hydration flicker.
- Single home for all UI copy (`apps/web/messages/{en,ar}.json`) with strict namespace parity across features.
- `apps/api` and `packages/shared` stay completely locale-agnostic, returning deterministic, testable error codes.
- Native RTL ergonomics across Radix/`shadcn/ui` overlays, Tailwind logical properties, Arabic typography, and directional motion.

### Trade-offs & Constraints
- Reading the `NEXT_LOCALE` cookie in Root Layout opts pages into dynamic server rendering (acceptable for a live-inventory library app where copy availability changes frequently).
- Developers must strictly avoid physical `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*`/`text-left`/`text-right` Tailwind utilities and hardcoded English UI strings.
- Every new domain/validation error code added to `packages/shared` or `apps/api` must have matching entries in both `messages/en.json` and `messages/ar.json`.

## Open Questions

None.
