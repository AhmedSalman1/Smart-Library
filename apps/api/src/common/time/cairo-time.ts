import { TZDate } from '@date-fns/tz';
import { addDays } from 'date-fns';
import { CAIRO_TZ, LOAN_DURATION_DAYS } from '@mini-library/shared/common';

const MS_PER_DAY = 86_400_000;

/**
 * Converts a UTC Date to a TZDate anchored in Africa/Cairo.
 */
export function toCairoDate(utcDate: Date): TZDate {
  return new TZDate(utcDate, CAIRO_TZ);
}

/**
 * Computes the loan due timestamp in UTC:
 * 14 calendar days from the borrow date in Africa/Cairo, at 23:59:59.999 Africa/Cairo.
 * Safe across Egypt DST spring-forward and fall-back transitions.
 */
export function calculateDueAt(
  borrowedAtUtc: Date,
  durationDays: number = LOAN_DURATION_DAYS,
): Date {
  const borrowedCairo = toCairoDate(borrowedAtUtc);
  const dueCairoDay = addDays(borrowedCairo, durationDays);
  const dueCairoEndOfDay = new TZDate(
    dueCairoDay.getFullYear(),
    dueCairoDay.getMonth(),
    dueCairoDay.getDate(),
    23,
    59,
    59,
    999,
    CAIRO_TZ,
  );

  return new Date(dueCairoEndOfDay.getTime());
}

/**
 * Returns true if the loan is past its due timestamp (no grace period).
 */
export function isLoanOverdue(dueAtUtc: Date, nowUtc: Date = new Date()): boolean {
  return nowUtc.getTime() > dueAtUtc.getTime();
}

/**
 * Computes the number of late calendar days in Africa/Cairo past dueAtUtc.
 * Returns 0 when referenceUtc <= dueAtUtc.
 * Any instant past dueAtUtc counts as at least 1 full late calendar day (no grace period).
 * Safe across Egypt DST transitions (23h / 25h wall-clock days).
 */
export function calculateLateDays(dueAtUtc: Date, referenceUtc: Date = new Date()): number {
  if (!isLoanOverdue(dueAtUtc, referenceUtc)) {
    return 0;
  }

  const dueCairo = toCairoDate(dueAtUtc);
  const refCairo = toCairoDate(referenceUtc);

  const dueCalendarUtc = Date.UTC(
    dueCairo.getFullYear(),
    dueCairo.getMonth(),
    dueCairo.getDate(),
  );
  const refCalendarUtc = Date.UTC(
    refCairo.getFullYear(),
    refCairo.getMonth(),
    refCairo.getDate(),
  );

  const calendarDays = Math.round((refCalendarUtc - dueCalendarUtc) / MS_PER_DAY);
  return Math.max(1, calendarDays);
}
