import { CAIRO_TZ } from '@mini-library/shared/common';
import { useFormatter, type DateTimeFormatOptions } from 'next-intl';

import type { Locale } from '@/i18n/config';

export const CAIRO_DATE_OPTIONS: DateTimeFormatOptions = {
  timeZone: CAIRO_TZ,
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};

export const CAIRO_DATE_TIME_OPTIONS: DateTimeFormatOptions = {
  timeZone: CAIRO_TZ,
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
};

export const EGP_CURRENCY_OPTIONS = {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0,
} as const satisfies Intl.NumberFormatOptions;

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatCairoDate(value: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, CAIRO_DATE_OPTIONS).format(toDate(value));
}

export function formatCairoDateTime(value: Date | string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, CAIRO_DATE_TIME_OPTIONS).format(toDate(value));
}

export function formatEgpCurrency(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, EGP_CURRENCY_OPTIONS).format(amount);
}

export function useLibraryFormatter() {
  const formatter = useFormatter();

  return {
    formatDate: (value: Date | string) => formatter.dateTime(toDate(value), CAIRO_DATE_OPTIONS),
    formatDateTime: (value: Date | string) =>
      formatter.dateTime(toDate(value), CAIRO_DATE_TIME_OPTIONS),
    formatRelativeTime: (value: Date | string, now?: Date) =>
      formatter.relativeTime(toDate(value), now),
    formatEgp: (amount: number) => formatter.number(amount, EGP_CURRENCY_OPTIONS),
  };
}
