export const LOCALES = ['en', 'ar'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

export type Direction = 'ltr' | 'rtl';

export function isLocale(value: string | undefined | null): value is Locale {
  return value === 'en' || value === 'ar';
}

export function getLocaleDirection(locale: Locale): Direction {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
