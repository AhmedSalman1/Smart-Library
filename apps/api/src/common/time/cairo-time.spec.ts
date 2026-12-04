import { describe, expect, it } from 'vitest';
import { calculateDueAt, calculateLateDays, isLoanOverdue } from './cairo-time.js';

describe('Africa/Cairo time helpers', () => {
  describe('calculateDueAt', () => {
    it('computes 14th calendar day at 23:59:59.999 Africa/Cairo during winter standard time (UTC+2)', () => {
      // 2026-01-10 12:00:00 Cairo (UTC+2)
      const borrowedAt = new Date('2026-01-10T10:00:00.000Z');
      const dueAt = calculateDueAt(borrowedAt);

      // 2026-01-24 23:59:59.999 Cairo (UTC+2) === 2026-01-24T21:59:59.999Z
      expect(dueAt.toISOString()).toBe('2026-01-24T21:59:59.999Z');
    });

    it('uses the Cairo calendar date when UTC timestamp is already past Cairo midnight', () => {
      // 2026-01-10T22:30:00.000Z === 2026-01-11 00:30:00 Cairo (UTC+2)
      const borrowedAt = new Date('2026-01-10T22:30:00.000Z');
      const dueAt = calculateDueAt(borrowedAt);

      // +14 days from Jan 11 Cairo => Jan 25 23:59:59.999 Cairo (UTC+2)
      expect(dueAt.toISOString()).toBe('2026-01-25T21:59:59.999Z');
    });

    it('computes 14th calendar day at 23:59:59.999 Africa/Cairo during summer DST (UTC+3)', () => {
      // 2026-07-01 15:00:00 Cairo (UTC+3)
      const borrowedAt = new Date('2026-07-01T12:00:00.000Z');
      const dueAt = calculateDueAt(borrowedAt);

      // 2026-07-15 23:59:59.999 Cairo (UTC+3) === 2026-07-15T20:59:59.999Z
      expect(dueAt.toISOString()).toBe('2026-07-15T20:59:59.999Z');
    });

    it('handles Egypt DST spring-forward transition (UTC+2 -> UTC+3 on 2026-04-24)', () => {
      // Borrowed before DST starts: 2026-04-15 14:00:00 Cairo (UTC+2)
      const borrowedAt = new Date('2026-04-15T12:00:00.000Z');
      const dueAt = calculateDueAt(borrowedAt);

      // Due after DST starts: 2026-04-29 23:59:59.999 Cairo (UTC+3) === 2026-04-29T20:59:59.999Z
      expect(dueAt.toISOString()).toBe('2026-04-29T20:59:59.999Z');
    });

    it('handles Egypt DST fall-back transition (UTC+3 -> UTC+2 on 2026-10-29)', () => {
      // Borrowed before DST ends: 2026-10-20 15:00:00 Cairo (UTC+3)
      const borrowedAt = new Date('2026-10-20T12:00:00.000Z');
      const dueAt = calculateDueAt(borrowedAt);

      // Due after DST ends: 2026-11-03 23:59:59.999 Cairo (UTC+2) === 2026-11-03T21:59:59.999Z
      expect(dueAt.toISOString()).toBe('2026-11-03T21:59:59.999Z');
    });
  });

  describe('isLoanOverdue', () => {
    const dueAt = new Date('2026-01-24T21:59:59.999Z');

    it('returns false before and at the exact dueAt millisecond', () => {
      expect(isLoanOverdue(dueAt, new Date('2026-01-24T21:59:59.000Z'))).toBe(false);
      expect(isLoanOverdue(dueAt, new Date('2026-01-24T21:59:59.999Z'))).toBe(false);
    });

    it('returns true immediately after dueAt (no grace period)', () => {
      expect(isLoanOverdue(dueAt, new Date('2026-01-24T22:00:00.000Z'))).toBe(true);
    });
  });

  describe('calculateLateDays', () => {
    it('returns 0 when returned on or before dueAt', () => {
      const dueAt = new Date('2026-01-24T21:59:59.999Z');
      expect(calculateLateDays(dueAt, new Date('2026-01-24T12:00:00.000Z'))).toBe(0);
      expect(calculateLateDays(dueAt, dueAt)).toBe(0);
    });

    it('counts full Cairo calendar days past dueAt with no grace period', () => {
      // Due 2026-01-24 23:59:59.999 Cairo (UTC+2)
      const dueAt = new Date('2026-01-24T21:59:59.999Z');

      // 1ms into day 15 (2026-01-25 00:00:00.000 Cairo) => 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-01-24T22:00:00.000Z'))).toBe(1);
      // End of day 15 (2026-01-25 23:59:59.999 Cairo) => still 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-01-25T21:59:59.999Z'))).toBe(1);
      // Start of day 16 (2026-01-26 00:00:00.000 Cairo) => 2 late days
      expect(calculateLateDays(dueAt, new Date('2026-01-25T22:00:00.000Z'))).toBe(2);
    });

    it('counts exact calendar days across Egypt DST spring-forward (23-hour day)', () => {
      // Due 2026-04-23 23:59:59.999 Cairo (UTC+2)
      const dueAt = new Date('2026-04-23T21:59:59.999Z');

      // 2026-04-24 01:00:00.000 Cairo (UTC+3, right after spring-forward) => 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-04-23T22:00:00.000Z'))).toBe(1);
      // 2026-04-24 23:59:59.999 Cairo (UTC+3) => still 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-04-24T20:59:59.999Z'))).toBe(1);
      // 2026-04-25 00:00:00.000 Cairo (UTC+3) => 2 late days
      expect(calculateLateDays(dueAt, new Date('2026-04-24T21:00:00.000Z'))).toBe(2);
    });

    it('counts exact calendar days across Egypt DST fall-back (25-hour day)', () => {
      // Due 2026-10-28 23:59:59.999 Cairo (UTC+3)
      const dueAt = new Date('2026-10-28T20:59:59.999Z');

      // 2026-10-29 00:00:00.000 Cairo (UTC+3) => 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-10-28T21:00:00.000Z'))).toBe(1);
      // 2026-10-29 23:30:00.000 Cairo (second 23:30 after fall-back, UTC+2) => still 1 late day
      expect(calculateLateDays(dueAt, new Date('2026-10-29T21:30:00.000Z'))).toBe(1);
      // 2026-10-30 00:00:00.000 Cairo (UTC+2) => 2 late days
      expect(calculateLateDays(dueAt, new Date('2026-10-29T22:00:00.000Z'))).toBe(2);
    });
  });
});
