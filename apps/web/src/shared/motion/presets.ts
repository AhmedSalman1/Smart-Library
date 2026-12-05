export const MOTION_EASE = {
  /** Smooth deceleration for reveals, dialogs, and drawers */
  out: [0.22, 1, 0.36, 1] as const,
  /** Quick crisp response for micro-interactions */
  inOut: [0.4, 0, 0.2, 1] as const,
};

export const MOTION_DURATION = {
  fast: 0.16, // Hover/tap micro-interactions
  normal: 0.28, // Dialogs, drawers, tab indicators
  reveal: 0.45, // Section fade-up reveals
} as const;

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

export const buttonTap = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.98 },
  transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut },
};

export const cardHover = {
  whileHover: { y: -2 },
  transition: { duration: MOTION_DURATION.fast, ease: MOTION_EASE.out },
};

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

export type Direction = 'ltr' | 'rtl';

/** Returns +1 in LTR and -1 in RTL for flipping horizontal x offsets */
export const getDirMultiplier = (dir: Direction): 1 | -1 => (dir === 'rtl' ? -1 : 1);

export const createDrawerSlideInlineEnd = (dir: Direction) => {
  const offscreenX = dir === 'rtl' ? '-100%' : '100%';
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
