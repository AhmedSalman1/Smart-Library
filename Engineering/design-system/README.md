# Mini Library — Design System (Dark-First SaaS with Light Mode)

- **Document:** Engineering / Design System Overview
- **Status:** Approved (Aligned with [T006](../../TDRs/T006-ui-styling-components-and-motion.md) & [T007](../../TDRs/T007-i18n-and-rtl.md))
- **Visual Direction:** Sleek Dark SaaS inspired by `saa-ai.webflow.io`, with a cohesive cool-slate Light mode and full English (LTR) / Arabic (RTL) support
- **Stack:** Tailwind CSS v4 (`@theme`), `next-themes`, `next-intl`, `shadcn/ui`, `lucide-react`, Framer Motion (`motion/react`)

---

## 1. Index

| File | Purpose |
| :--- | :--- |
| [tokens.css](./tokens.css) | Complete Tailwind CSS v4 `@theme` tokens mapped to semantic `:root` (Light) and `.dark` (Dark) CSS variables, typography scale, radii, container width, and signature gradient utilities |
| [components.md](./components.md) | `shadcn/ui` component styling rules, Light/Dark theme toggle spec, button/card/input variants, and Mini Library domain UI patterns |
| [motion.md](./motion.md) | Framer Motion (`motion/react`) presets (section fade-up reveals, hover/tap micro-interactions, dialog/drawer transitions) and `prefers-reduced-motion` rules |

---

## 2. Theme Architecture (`next-themes`)

- **Default Brand Experience:** **Dark mode (`#181B20`)** is the default theme (`defaultTheme="dark"`, `enableSystem={false}`, `attribute="class"`).
- **Zero Hydration Flash (FOUC):** `ThemeProvider` from `next-themes` wraps the app in `apps/web/src/shared/providers/`, and `<html lang={locale} dir={dir} suppressHydrationWarning>` prevents class-attribute mismatch warnings on hydration.
- **Zero Hardcoded Colors:** Every component and base style consumes semantic CSS variables (via Tailwind `@theme` utilities like `bg-canvas`, `bg-surface`, `text-heading`, `text-body`, `border-border-card`) defined in `:root` (Light) and `.dark` (Dark) inside [tokens.css](./tokens.css).

---

## 3. Core Visual Principles (Consistent Across Both Modes)

1. **Flat Depth via Tonal Contrast & `1px` Borders:**
   - Avoid heavy drop shadows in both Dark and Light modes. Separate elevation layers strictly by stepping from Canvas → Elevated Surface with crisp `1px` borders (`--border` for cards/dividers, `--input` for interactive inputs).
2. **Restrained Signature Accent:**
   - The Purple-to-Salmon linear gradient (`92deg`, `#A770EF → #FDB99B`) is reserved for **brand accents, active indicators, and subtle low-opacity ambient glows**.
   - For **display text highlights** (`.text-gradient-signature`), Dark mode uses `#A770EF → #FDB99B` (`92deg`), while Light mode automatically switches to a deeper high-contrast variant (`#7C3AED → #E8795A`, `92deg`) with softer ambient glow opacity so text stays sharp and legible.
3. **High-Contrast Editorial Readability:**
   - Headings use **Inter SemiBold (600)** (`--heading`).
   - Body copy and secondary metadata use **Montserrat Regular (400)** (`--foreground` and `--muted-foreground`).
   - Primary buttons invert cleanly across modes: `#D0D6DE` fill / `#181B20` text in Dark mode, mirrored to `#181B20` fill / `#FEFEFD` text in Light mode—always in a `50px` pill shape.
4. **Unchanged Geometry:**
   - Container max width: `1280px` with responsive horizontal padding (`16px` mobile, `24px` tablet, `32px` desktop).
   - Feature / hero / KPI cards: `20px` radius.
   - Standard content cards, tables, and form inputs: `10px` radius.
   - Action buttons, theme toggle, and status pills: `50px` (full pill) radius.

---

## 4. Dual-Theme Color Palette Reference

| Semantic Token | Dark Mode (Default `.dark`) | Light Mode (`:root`) | Usage |
| :--- | :--- | :--- | :--- |
| `--background` (`canvas`) | `#181B20` | `#F5F7FA` | Page background (cool charcoal / soft cool off-white) |
| `--card` / `--popover` (`surface`) | `#1D2127` | `#FFFFFF` | Cards, panels, dialogs, drawers, navbar surface |
| `--surface-hover` | `#242931` | `#EEF1F6` | Subtle hover state on interactive rows/cards/buttons |
| `--border` (`border-card`) | `#333A44` | `#D8DEE8` | `1px` borders on cards, tables, and section dividers |
| `--input` (`border-input`) | `#555D6A` | `#B8C2D1` | `1px` borders on inputs, selects, and outline/toggle buttons |
| `--heading` | `#FEFEFD` | `#181B20` | Display titles, section headings, book titles |
| `--foreground` (`body`) | `#D0D6DE` | `#333A44` | Primary body copy |
| `--muted-foreground` (`muted`) | `#A0A7B3` | `#5C6675` | Secondary labels, author metadata, timestamps, placeholders |
| `--primary` / `--primary-foreground` | `#D0D6DE` / `#181B20` | `#181B20` / `#FEFEFD` | Primary pill button fill & text |
| `--gradient-signature` | `92deg, #A770EF → #FDB99B` | `92deg, #A770EF → #FDB99B` | Brand accents, accent CTA fill |
| `--gradient-signature-text` | `92deg, #A770EF → #FDB99B` | `92deg, #7C3AED → #E8795A` | High-contrast display text highlights |

### Semantic Status Colors (WCAG AA ≥ 4.5:1 in Both Modes)
Used as soft tinted pill badges with a `1px` border:

| Domain State | Dark Mode Text / Bg / Border | Light Mode Text / Bg / Border |
| :--- | :--- | :--- |
| **Available / Paid (`success`)** | `#4ADE80` / `rgba(74,222,128,0.12)` / `rgba(74,222,128,0.28)` | `#15803D` / `rgba(21,128,61,0.10)` / `rgba(21,128,61,0.28)` |
| **Active Loan / Due Soon (`warning`)** | `#FBBF24` / `rgba(251,191,36,0.12)` / `rgba(251,191,36,0.28)` | `#B45309` / `rgba(180,83,9,0.10)` / `rgba(180,83,9,0.28)` |
| **Overdue / Unpaid Fine / Unavailable (`destructive`)** | `#F87171` / `rgba(248,113,113,0.12)` / `rgba(248,113,113,0.28)` | `#DC2626` / `rgba(220,38,38,0.10)` / `rgba(220,38,38,0.28)` |

---

## 5. Typography Scale (English LTR & Arabic RTL)

Loaded via `next/font/google` in `apps/web/src/app/layout.tsx`:
- **English (`en`, LTR):** `Inter` (600) for headings (`--font-inter`) and `Montserrat` (400) for body/UI (`--font-montserrat`).
- **Arabic (`ar`, RTL):** **`IBM Plex Sans Arabic`** (`400`, `600`, `--font-ibm-plex-sans-arabic`) automatically bound to `:lang(ar)` and `[dir="rtl"]` in [tokens.css](./tokens.css), with `letter-spacing: 0` on Arabic headings so cursive glyph connections stay crisp.

| Role | English Font | Arabic Font | Weight | Size | Line Height | Tracking (EN / AR) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| Display / Hero (`h1`) | Inter | IBM Plex Sans Arabic | 600 | `64px` (`4rem`) | `1.08` | `-0.03em` / `0` |
| Page Title (`h2`) | Inter | IBM Plex Sans Arabic | 600 | `40px` (`2.5rem`) | `1.15` | `-0.025em` / `0` |
| Section Heading (`h3`) | Inter | IBM Plex Sans Arabic | 600 | `28px` (`1.75rem`) | `1.22` | `-0.02em` / `0` |
| Card / Dialog Heading (`h4`) | Inter | IBM Plex Sans Arabic | 600 | `20px` (`1.25rem`) | `1.3` | `-0.015em` / `0` |
| Body Large (Lead / Subtitle) | Montserrat | IBM Plex Sans Arabic | 400 | `18px` (`1.125rem`) | `1.6` | `0` / `0` |
| Body Default | Montserrat | IBM Plex Sans Arabic | 400 | `16px` (`1rem`) | `1.6` | `0` / `0` |
| Body Small / UI Meta | Montserrat | IBM Plex Sans Arabic | 400 | `14px` (`0.875rem`) | `1.5` | `0.01em` / `0` |

---

## 6. Internationalization & RTL/LTR Rules (`T007`)

- **CSS Logical Properties Only:** Always use Tailwind v4 logical utilities (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`) instead of physical `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*`/`text-left`/`text-right`.
- **Radix Direction Context:** Wrap the app in Radix UI's `<DirectionProvider dir={dir}>` so `Dialog`, `DropdownMenu`, `Select`, `Sheet`, and `Tooltip` mirror natively in RTL.
- **Directional Icons:** Mirror directional `lucide-react` icons (`ArrowRight`, `ChevronRight`, etc.) using `rtl:rotate-180`.
- **Locale-Aware Formatting:** Format Cairo dates, relative times, and EGP currency (`5 EGP` / `5 ج.م`) through `next-intl`'s `useFormatter()`.

---

## 7. Applying the System to Mini Library Views

- **Top Navigation Bar:** `1280px` container on `bg-surface` with a `1px` bottom `border-border-card`, brand mark with subtle Purple-to-Salmon accent, role-aware links, auth pill button, and the flat-bordered **LanguageToggle** (`AR`/`EN`) sitting beside **ThemeToggle**.
- **Public Catalog (P002):** Hero header with subtle ambient glow (`.bg-ambient-glow`) and `.text-gradient-signature` highlight word, `10px` search/filter bar (`border-border-input`), responsive grid of `10px` book cards (`bg-surface`, `border-border-card`) with copy availability pill (`3 / 5 Available`) and primary pill **Borrow** CTA.
- **Member Dashboard (P003–P005):** `20px` feature summary cards at top (Active Loans `X / 3`, Next Due Date in Cairo time, Unpaid Fines in `EGP`), followed by `10px` loan and fine lists.
- **Librarian Workspace (P001, P004, P005):** Clean `10px` bordered data tables (`bg-surface`, `border-border-card` dividers) with one-click **Confirm Return** and **Mark Paid** pill buttons triggering confirmation dialogs.
