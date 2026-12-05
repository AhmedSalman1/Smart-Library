'use client';

import { Globe } from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { LOCALE_COOKIE_NAME, type Locale } from '@/i18n/config';
import { buttonTap } from '@/shared/motion';
import { cn } from '@/shared/utils';

export interface LanguageToggleProps {
  className?: string;
}

export function LanguageToggle({ className }: LanguageToggleProps) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('common');

  const isArabic = locale === 'ar';
  const nextLocale: Locale = isArabic ? 'en' : 'ar';
  const label = isArabic ? 'EN' : 'AR';
  const ariaLabel = isArabic ? t('switchToEnglish') : t('switchToArabic');

  const handleToggle = () => {
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  };

  return (
    <motion.button
      type="button"
      onClick={handleToggle}
      aria-label={ariaLabel}
      whileHover={buttonTap.whileHover}
      whileTap={buttonTap.whileTap}
      transition={buttonTap.transition}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-1.5 rounded-[50px] border border-border-input bg-surface px-3 text-[13px] font-medium text-heading transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
        className,
      )}
    >
      <Globe className="h-3.5 w-3.5 text-heading" aria-hidden="true" />
      <span>{label}</span>
    </motion.button>
  );
}
