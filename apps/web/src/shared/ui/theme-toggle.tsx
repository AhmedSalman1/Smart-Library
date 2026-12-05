'use client';

import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

import { buttonTap, MOTION_DURATION, MOTION_EASE } from '@/shared/motion';
import { cn } from '@/shared/utils';

const emptySubscribe = () => () => {};

function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useTranslations('common');
  const mounted = useIsMounted();

  const isDark = resolvedTheme !== 'light';
  const ariaLabel = isDark ? t('switchToLightMode') : t('switchToDarkMode');

  return (
    <motion.button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={ariaLabel}
      whileHover={buttonTap.whileHover}
      whileTap={buttonTap.whileTap}
      transition={buttonTap.transition}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-[50px] border border-border-input bg-surface text-heading transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
        className,
      )}
    >
      {!mounted ? (
        <span className="h-4 w-4" aria-hidden="true" />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? 'sun' : 'moon'}
            initial={{ opacity: 0, rotate: -20 }}
            animate={{ opacity: 1, rotate: 0 }}
            exit={{ opacity: 0, rotate: 20 }}
            transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.inOut }}
            className="inline-flex items-center justify-center"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-heading" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-heading" aria-hidden="true" />
            )}
          </motion.span>
        </AnimatePresence>
      )}
    </motion.button>
  );
}
