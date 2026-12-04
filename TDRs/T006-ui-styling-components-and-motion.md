# T006 — UI Styling, Component Library & Motion Stack (Tailwind CSS v4, shadcn/ui & Framer Motion)

- **ID:** T006
- **Status:** Approved
- **Dependencies:** T001, T002, T007
- **Related PRDs:** P001, P002, P003, P004, P005

## Context

`apps/web` (Next.js 16, T002) serves three distinct user journeys: public catalog browsing and filtering (P002), Member authentication, instant borrowing (up to 3 books), and loan/fine tracking (P001, P003–P005), and Librarian return confirmation and fine settlement (P004, P005).

To deliver a cohesive, sleek **Dark SaaS** interface inspired by `saa-ai.webflow.io` (deep charcoal surfaces by default, 1px slate borders, pill buttons, purple-to-salmon signature gradient accents, and `Inter` + `Montserrat` typography) with an optional Light mode that preserves the exact same cool-slate SaaS identity—without building accessible UI primitives or animation physics from scratch—we need a unified styling, component, theming, icon, and motion stack inside `apps/web`.

## Decision

Adopt the following frontend UI stack exclusively inside `apps/web`:

1. **Styling — Tailwind CSS v4 (CSS-first `@theme`):**
   - Use Tailwind CSS v4 with CSS-first configuration (`@import "tailwindcss";` and `@theme` tokens mapped to semantic CSS variables) as the single source of truth for palette, typography (`Inter`, `Montserrat`, and **`IBM Plex Sans Arabic`** via `next/font/google`), radii (`50px`, `20px`, `10px`), and `1280px` container sizing.
   - Enforce **CSS Logical Properties** (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`) across all components for native LTR/RTL mirroring (T007).
2. **Theming — `next-themes` (Light/Dark Toggle, Dark Default):**
   - Use `next-themes` configured with `attribute="class"`, `defaultTheme="dark"`, and `enableSystem={false}` so Dark mode (`#181B20`) remains the default brand experience and switching themes has zero hydration flash (FOUC).
   - Define all color tokens via semantic CSS variables in `:root` (Light) and `.dark` (Dark) with no hardcoded hex colors in base styles.
3. **Component Library & Icons — `shadcn/ui` + `lucide-react`:**
   - Use `shadcn/ui` primitives copied directly into `apps/web/src/shared/ui/` styled with our semantic tokens, wrapped in Radix UI's `<DirectionProvider dir={dir}>` so overlays (`Dialog`, `DropdownMenu`, `Select`, `Sheet`, `Tooltip`) behave natively in RTL (T007).
   - Standardize on **`lucide-react`** for all UI icons, mirroring directional icons (`ArrowRight`, `ChevronRight`, etc.) with `rtl:rotate-180`.
4. **Motion — Framer Motion (`motion` package / `motion/react`):**
   - Use the modern **`motion`** package (`import { ... } from "motion/react"`) for subtle, GPU-accelerated transitions: section fade-up reveals, hover/tap micro-interactions, theme-toggle icon transitions, and RTL-aware dialog/drawer transitions, globally respecting `prefers-reduced-motion`.

Detailed design tokens, component specifications, and motion presets are documented in [Engineering/design-system/](../Engineering/design-system/README.md).

## Alternatives Considered

| Alternative | Why Not Chosen |
| :--- | :--- |
| **Tailwind CSS v3 (`tailwind.config.js`)** | Superseded by Tailwind v4's faster Oxide engine and cleaner CSS-native `@theme` token workflow. |
| **MUI / Chakra UI / Ant Design** | Heavy runtime styling overhead, opinionated visual defaults that fight a custom flat SaaS aesthetic, and harder to customize cleanly with Tailwind v4 tokens. |
| **Dark-only (no Light toggle)** | Reduces accessibility/preference flexibility for daytime library/desk usage; supporting Light mode via semantic CSS variables + `next-themes` adds minimal complexity while preserving brand identity. |
| **Legacy `framer-motion` package** | Superseded by the modern ESM-first `motion` (`motion/react`) package with cleaner React 19 / Next.js 16 support. |
| **CSS-only transitions (no Framer Motion)** | Sufficient for simple hover states, but lacks declarative viewport reveals, spring micro-interactions, and coordinated exit animations (`AnimatePresence`) for dialogs, drawers, and theme-toggle icons. |

## Consequences

### Positive
- Zero runtime CSS-in-JS overhead; Tailwind v4 compiles minimal static CSS directly from `@theme` tokens.
- Zero FOUC on initial load and seamless Light/Dark switching via `next-themes` with Dark mode preserved as the default brand experience.
- Full code ownership of `shadcn/ui` components inside `apps/web/src/shared/ui/` ensures strict adherence to the flat surface system (tonal contrast + `1px` borders, no heavy drop shadows) across both themes.
- Consistent, accessible motion language with built-in `prefers-reduced-motion` support and unified `lucide-react` iconography.
- `Inter` and `Montserrat` loaded via `next/font/google` eliminate layout shift and external font flashes.

### Trade-offs & Constraints
- Framer Motion (`motion/react`) and `next-themes` require `"use client"` boundaries in Next.js 16 App Router; Server Components (such as the initial public catalog shell) must wrap only interactive/animated subtrees in lightweight client wrappers, and `<html>` requires `suppressHydrationWarning`.
- Both `:root` (Light) and `.dark` (Dark) tokens must be maintained in sync whenever new semantic colors are introduced, avoiding hardcoded hex values in components.
- `shadcn/ui` components live in the repo and are updated manually when upstream primitives evolve.

## Open Questions

None.

## Closed Questions (Decisions)

### Q6.1 — Icon Library
- **Decision:** Standardize on **`lucide-react`** across `apps/web`.
- **Status:** Closed

### Q6.2 — Theme Mode Scope (Dark-Only vs. Light/Dark Toggle)
- **Decision:** Support a **Light/Dark theme toggle** powered by **`next-themes`** (`attribute="class"`, `defaultTheme="dark"`, `enableSystem={false}`), keeping Dark mode (`#181B20`) as the default brand experience and preserving the cool-slate flat SaaS visual identity across both modes.
- **Status:** Closed

### Q6.3 — Framer Motion Package (`motion` vs. `framer-motion`)
- **Decision:** Use the modern **`motion`** package (`import { ... } from "motion/react"`).
- **Status:** Closed
