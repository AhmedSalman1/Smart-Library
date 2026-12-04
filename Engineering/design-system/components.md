# Mini Library — Component Specifications (`shadcn/ui`)

- **Document:** Engineering / Design System / Components
- **Location in Codebase:** `apps/web/src/shared/ui/` (base primitives), composed inside `apps/web/src/features/*`
- **Styling Rule:** Flat tonal surfaces (`bg-surface` on `bg-canvas`), `1px` borders (`border-border-card` / `border-border-input`), no heavy drop shadows, and zero hardcoded hex values so every component adapts seamlessly between **Dark (default)** and **Light** modes.

---

## 1. Buttons (`Button`)

All buttons use **`rounded-[50px]` (pill radius)**, `font-sans` (`14px`–`16px`), and `buttonTap` micro-interaction.

| Variant | Background | Text | Border | Hover State | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `primary` | `bg-primary` (`#D0D6DE` dark / `#181B20` light) | `text-primary-foreground` (`#181B20` dark / `#FEFEFD` light) | none | `opacity-90` | Primary CTAs (**Borrow Book**, **Sign In**, **Confirm Return**, **Mark Paid**) |
| `secondary` | `bg-surface` | `text-heading` | `1px solid var(--input)` | `bg-surface-hover` | Secondary actions (**Cancel**, **Reset Filters**, **View Details**) |
| `ghost` | `transparent` | `text-body` | none | `bg-surface-hover` | Navbar links, icon buttons, subtle actions |
| `accent` | `bg-gradient-signature` | `#181B20` (always dark ink on bright gradient) | none | `opacity-90` | Reserved strictly for **one** high-priority hero CTA |
| `destructive` | `bg-destructive-surface` | `text-destructive` | `1px solid var(--status-destructive-border)` | `opacity-90` | Irreversible or warning actions |

**Disabled State:** `opacity-45 cursor-not-allowed pointer-events-none` (e.g., Borrow button when `availableCopies === 0` or member reached 3 active loans).

---

## 2. Header Controls (`ThemeToggle` & `LanguageToggle`)

Both toggles sit side-by-side in the top navigation bar using the exact same flat `1px`-bordered `50px` pill geometry (`bg-surface`, `1px solid var(--input)`, `hover:bg-surface-hover`, `focus-visible:ring-2 focus-visible:ring-ring/25`).

### 2.1 Theme Toggle (`ThemeToggle`)
- **Shape & Size:** `h-9 w-9 rounded-[50px]` (circular pill) with `inline-flex items-center justify-center`.
- **Icons (`lucide-react`):**
  - Displays `Sun` (`16px`, `text-heading`) when in Dark mode (action: switch to Light).
  - Displays `Moon` (`16px`, `text-heading`) when in Light mode (action: switch to Dark).
- **Motion (`motion/react`):** Wrap the active icon in `<AnimatePresence mode="wait" initial={false}>` with a subtle `160ms` opacity + slight rotation (`rotate: -20 → 0 → 20`) and `buttonTap` scale feedback (automatically flattened under `prefers-reduced-motion`).
- **Hydration Safety:** Render a neutral placeholder icon box until mounted (`useEffect`), avoiding SSR/client icon mismatch while `next-themes` applies the `.dark` class pre-hydration.
- **Accessibility:** Dynamic localized `aria-label` (`"Switch to light mode"` / `"Switch to dark mode"` in EN & AR) and `type="button"`.

### 2.2 Language Toggle (`LanguageToggle`)
- **Shape & Size:** `h-9 px-3 rounded-[50px]` pill matching `ThemeToggle` height (`36px`) and `1px solid var(--input)` border, placed directly beside `ThemeToggle` in the header.
- **Label:** Displays compact uppercase target/active locale code (`AR` when currently viewing English; `EN` when currently viewing Arabic) in `13px` medium `text-heading` (optionally paired with a `14px` `Languages` or `Globe` icon from `lucide-react`).
- **Behavior (`next-intl` Cookie Mode, T007):** On click, updates the `NEXT_LOCALE` cookie (`ar` ↔ `en`, `path=/`, `SameSite=Lax`) and calls `router.refresh()` for an instant SSR re-render with updated `<html lang dir>` and zero URL changes.
- **Motion & Accessibility:** Uses `buttonTap` micro-interaction and a localized `aria-label` (e.g., `"Switch language to Arabic"` / `"التبديل إلى اللغة الإنجليزية"`).

---

## 3. RTL & Logical Property Guidelines (`T007`)

- **CSS Logical Properties Only:** All component padding, margin, borders, radii, alignment, and positioning must use Tailwind v4 logical utilities (`ms-*`/`me-*`, `ps-*`/`pe-*`, `start-*`/`end-*`, `text-start`/`text-end`, `border-s`/`border-e`, `rounded-s`/`rounded-e`)—never physical `left`/`right` classes.
- **Radix UI Direction Provider:** Wrap the root app in `<DirectionProvider dir={dir}>` from `@radix-ui/react-direction` so `shadcn/ui` `Dialog`, `DropdownMenu`, `Select`, `Sheet`, and `Tooltip` align and navigate natively in RTL.
- **Directional Icons:** Mirror directional `lucide-react` icons (`ArrowRight`, `ArrowLeft`, `ChevronRight`, `ChevronLeft`, `LogOut`) using `rtl:rotate-180`. Non-directional icons (`BookOpen`, `Search`, `Sun`, `Moon`, `Check`) stay unmirrored.

---

## 4. Cards (`Card`)

Two explicit shape tiers consistent across both themes:

| Tier | Radius | Surface | Border | Usage |
| :--- | :---: | :---: | :---: | :--- |
| **Feature Card** (`variant="feature"`) | `20px` (`rounded-[20px]`) | `bg-surface` | `1px solid var(--border)` | Hero highlights, KPI summary cards (Active Loans `2 / 3`, Unpaid Fines `15 EGP`), Auth container card |
| **Content Card** (`variant="content"`) | `10px` (`rounded-[10px]`) | `bg-surface` | `1px solid var(--border)` | Book catalog cards, individual loan items, filter panels |

- Interactive cards transition border color to `border-border-input` on hover (`transition-colors duration-150`) and may pair with `cardHover` (`y: -2`)—no drop shadows in either Light or Dark mode.

---

## 5. Form Controls (`Input`, `Select`, `Label`)

- **Radius:** `10px` (`rounded-[10px]`).
- **Surface:** `bg-canvas` (recessed slightly inside `bg-surface` cards) or `bg-surface` directly on `bg-canvas`.
- **Border:** `1px solid var(--input)`.
- **Text / Placeholder:** `text-heading` typed value, `placeholder:text-muted` (`14px`–`16px` Montserrat).
- **Focus Ring:** `focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25`.
- **Validation Error:** Border shifts to `border-destructive` with `14px` `text-destructive` message below (driven directly by `packages/shared` Zod v4 schemas).

---

## 6. Badges (`Badge`) — Mini Library Domain States

All badges are compact pills (`rounded-[50px]`, `12px`–`14px`, `1px` border) using semantic status tokens that meet WCAG AA (≥ 4.5:1) in both Dark and Light modes:

| Domain State | Text Token | Background Token | Border Token |
| :--- | :--- | :--- | :--- |
| **Available** (`availableCopies >= 1`) / **Paid** (`PAID`) | `text-success` | `bg-success-surface` | `border-success-border` |
| **Active Loan** / **Due Soon** | `text-warning` | `bg-warning-surface` | `border-warning-border` |
| **Unavailable** (`0 copies`) / **Overdue** / **Unpaid Fine** (`UNPAID`) | `text-destructive` | `bg-destructive-surface` | `border-destructive-border` |
| **Category Tag** / **Role (`Member` / `Librarian`)** | `text-body` | `bg-surface-hover` | `border-border-card` |

---

## 7. Dialogs, Drawers & Tables

- **Dialog (`shadcn/ui Dialog`):** `10px` radius, `bg-surface`, `1px solid var(--border)`, backdrop `bg-canvas/80 backdrop-blur-xs`, animated with `backdropFade` + `dialogSurface`.
- **Drawer / Sheet (`shadcn/ui Sheet`):** `bg-surface` with `1px solid var(--border)` inline-start/end border (`border-s`/`border-e`), animated with RTL-aware `createDrawerSlideInlineEnd(dir)`.
- **Data Tables (Librarian Returns & Fines):** Wrapped in a `10px` bordered `bg-surface` container (`border-border-card`); header text `text-muted` (`14px` uppercase/tracked), body rows `text-body` with `1px solid var(--border)` horizontal dividers and `hover:bg-surface-hover` highlight.
