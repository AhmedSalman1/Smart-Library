# Mini Library — Motion Presets & Animation Guidelines

- **Document:** Engineering / Design System / Motion
- **Library:** Framer Motion (`motion/react`, per [T006](../../TDRs/T006-ui-styling-components-and-motion.md))
- **Motion Character:** Smooth, restrained, SaaS-grade — never bouncy, distracting, or slow.

---

## 1. Global Reduced-Motion Rule (Mandatory)

Wrap the application root inside `apps/web/src/shared/providers/` with Framer Motion's `MotionConfig`:

```tsx
<MotionConfig reducedMotion="user">
  {children}
</MotionConfig>
```

- When the user enables `prefers-reduced-motion: reduce`, transform animations (`y`, `scale`, `x`) are automatically suppressed while preserving instant/opacity feedback.
- Animate **only GPU-composited properties** (`opacity`, `transform`). Never animate `height`, `width`, `top`, `left`, or `border-color` via Framer Motion (use CSS transitions for subtle border/background hover shifts).

---

## 2. Timing & Easing Curves

```ts
// Recommended target file: apps/web/src/shared/motion/presets.ts

export const MOTION_EASE = {
  /** Smooth deceleration for reveals, dialogs, and drawers */
  out: [0.22, 1, 0.36, 1] as const,
  /** Quick crisp response for micro-interactions */
  inOut: [0.4, 0, 0.2, 1] as const,
};

export const MOTION_DURATION = {
  fast: 0.16,     // Hover/tap micro-interactions
  normal: 0.28,   // Dialogs, drawers, tab indicators
  reveal: 0.45,   // Section fade-up reveals
};
```

---

## 3. Standard Motion Presets

### 3.1 Section Fade-Up Reveal
Used for page headers, hero sections, KPI summary strips, and catalog grids entering the viewport.

```ts
export const fadeUpSection = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.reveal,
      ease: MOTION_EASE.out,
    },
  },
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};
```
- **Viewport rule:** Always use `viewport={{ once: true, amount: 0.15 }}` so sections animate once on scroll and never replay awkwardly when scrolling back up.

### 3.2 Hover & Tap Micro-Interactions
Used on primary/secondary pill buttons and interactive book cards.

```ts
export const buttonTap = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.98 },
  transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut },
};

export const cardHover = {
  whileHover: { y: -2 },
  transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
};
```
- Combine `cardHover` with CSS `hover:border-border-input` transition for crisp tonal elevation without drop shadows in both Dark and Light modes.

### 3.3 Dialog / Modal Transitions
Used for **Confirm Borrow**, **Confirm Return (Librarian)**, and **Mark Fine Paid (Librarian)** modals.

```ts
export const backdropFade = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: MOTION_EASE.out } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: MOTION_EASE.inOut } },
};

export const dialogSurface = {
  hidden: { opacity: 0, scale: 0.96, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE.out },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 6,
    transition: { duration: 0.18, ease: MOTION_EASE.inOut },
  },
};
```

### 3.4 Drawer / Sheet Transitions (RTL-Aware)
Used for mobile navigation menus and catalog filter drawers on smaller viewports. Horizontal slide offsets must flip based on document direction (`dir`) so drawers always enter from the inline-end edge (`100%` in LTR, `-100%` in RTL):

```ts
export type Direction = "ltr" | "rtl";

/** Returns +1 in LTR and -1 in RTL for flipping horizontal x offsets */
export const getDirMultiplier = (dir: Direction) => (dir === "rtl" ? -1 : 1);

export const createDrawerSlideInlineEnd = (dir: Direction) => {
  const offscreenX = dir === "rtl" ? "-100%" : "100%";
  return {
    hidden: { x: offscreenX, opacity: 0.8 },
    visible: {
      x: 0,
      opacity: 1,
      transition: { duration: MOTION_DURATION.normal, ease: MOTION_EASE.out },
    },
    exit: {
      x: offscreenX,
      opacity: 0.8,
      transition: { duration: 0.2, ease: MOTION_EASE.inOut },
    },
  };
};
```

- **RTL Rule for Horizontal Motion (`T007`):** Vertical (`y`), scale, and opacity presets (`fadeUpSection`, `dialogSurface`, `buttonTap`, `cardHover`) are direction-agnostic. Any horizontal slide or nudge (`x` offset) must multiply by `getDirMultiplier(dir)` so motion flows naturally in both English (LTR) and Arabic (RTL).

---

## 4. Next.js 16 App Router Usage Rule

- Keep Server Components (`src/app/page.tsx`) clean: expose small reusable client wrappers in `apps/web/src/shared/motion/` (e.g., `<RevealSection>`, `<MotionCard>`) marked `"use client"` rather than turning entire pages into client components solely for animation.
