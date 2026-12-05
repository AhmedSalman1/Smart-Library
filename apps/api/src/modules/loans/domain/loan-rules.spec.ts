import { describe, expect, it } from 'vitest';
import { computeLoanDueDate, evaluateLoanOverdueStatus } from './loan-rules.js';

describe('loan-rules', () => {
  describe('computeLoanDueDate', () => {
    it('computes 23:59:59.999 Africa/Cairo on day 14 in winter time (UTC+2)', () => {
      // 2026-12-03T10:00:00.000Z -> 2026-12-03 12:00 Cairo
      // +14 days -> 2026-12-17 23:59:59.999 Cairo (UTC+2) -> 2026-12-17T21:59:59.999Z
      const borrowedAt = new Date('2026-12-03T10:00:00.000Z');
      const dueAt = computeLoanDueDate(borrowedAt);

      expect(dueAt.toISOString()).toBe('2026-12-17T21:59:59.999Z');
    });

    it('uses the Cairo calendar date when borrowed near UTC midnight', () => {
      // 2026-12-03T22:30:00.000Z -> 2026-12-04 00:30 Cairo
      // +14 days -> 2026-12-18 23:59:59.999 Cairo (UTC+2) -> 2026-12-18T21:59:59.999Z
      const borrowedAt = new Date('2026-12-03T22:30:00.000Z');
      const dueAt = computeLoanDueDate(borrowedAt);

      expect(dueAt.toISOString()).toBe('2026-12-18T21:59:59.999Z');
    });

    it('handles Egypt DST spring-forward transition safely (UTC+2 -> UTC+3)', () => {
      // Egypt DST starts last Friday of April (2026-04-24 00:00 -> 01:00, UTC+3)
      // Borrowed 2026-04-15 12:00 Cairo (UTC+2) -> +14 days = 2026-04-29 23:59:59.999 Cairo (UTC+3)
      const borrowedAt = new Date('2026-04-15T10:00:00.000Z');
      const dueAt = computeLoanDueDate(borrowedAt);

      expect(dueAt.toISOString()).toBe('2026-04-29T20:59:59.999Z');
    });
  });

  describe('evaluateLoanOverdueStatus', () => {
    const dueAt = new Date('2026-12-17T21:59:59.999Z'); // 2026-12-17 23:59:59.999 Cairo

    it('returns non-overdue zeros for RETURNED loans even when nowUtc is past dueAt', () => {
      const result = evaluateLoanOverdueStatus(
        { status: 'RETURNED', dueAt },
        new Date('2026-12-25T10:00:00.000Z'),
      );

      expect(result).toEqual({
        isOverdue: false,
        liveLateDays: 0,
        liveAccruedFineEgp: 0,
      });
    });

    it('returns non-overdue zeros for ACTIVE loans before or exactly at dueAt', () => {
      expect(
        evaluateLoanOverdueStatus(
          { status: 'ACTIVE', dueAt },
          new Date('2026-12-17T21:59:59.000Z'),
        ),
      ).toEqual({
        isOverdue: false,
        liveLateDays: 0,
        liveAccruedFineEgp: 0,
      });

      expect(evaluateLoanOverdueStatus({ status: 'ACTIVE', dueAt }, dueAt)).toEqual({
        isOverdue: false,
        liveLateDays: 0,
        liveAccruedFineEgp: 0,
      });
    });

    it('returns 1 late day and 5 EGP immediately after dueAt (no grace period)', () => {
      // 1 millisecond past 23:59:59.999 Cairo -> 2026-12-18 00:00:00.000 Cairo
      const result = evaluateLoanOverdueStatus(
        { status: 'ACTIVE', dueAt },
        new Date('2026-12-17T22:00:00.000Z'),
      );

      expect(result).toEqual({
        isOverdue: true,
        liveLateDays: 1,
        liveAccruedFineEgp: 5,
      });
    });

    it('computes multiple Cairo calendar late days and multiplies by 5 EGP', () => {
      // 2026-12-20 12:00 Cairo -> 3 calendar days past 2026-12-17
      const result = evaluateLoanOverdueStatus(
        { status: 'ACTIVE', dueAt },
        new Date('2026-12-20T10:00:00.000Z'),
      );

      expect(result).toEqual({
        isOverdue: true,
        liveLateDays: 3,
        liveAccruedFineEgp: 15,
      });
    });
  });
});
