import type { MemberLoanResponse } from '@mini-library/shared/loans';
import { describe, expect, it } from 'vitest';

import { getBorrowEligibility, getEarliestDueAt } from './borrow-eligibility';

const BOOK_ID = '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a';
const OTHER_BOOK_ID = '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6b';

function makeLoan(overrides: Partial<MemberLoanResponse>): MemberLoanResponse {
  return {
    id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6c',
    status: 'ACTIVE',
    borrowedAt: '2026-12-01T10:00:00.000Z',
    dueAt: '2026-12-15T21:59:59.000Z',
    returnedAt: null,
    returnedByLibrarianId: null,
    isOverdue: false,
    liveLateDays: 0,
    liveAccruedFineEgp: 0,
    book: {
      id: BOOK_ID,
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      category: 'Software Engineering',
    },
    fine: null,
    ...overrides,
  };
}

describe('borrow-eligibility', () => {
  describe('getBorrowEligibility', () => {
    it('allows borrowing when copies are available and below the concurrent limit', () => {
      expect(
        getBorrowEligibility({
          bookId: BOOK_ID,
          availableCopies: 2,
          activeCount: 1,
          activeBookIds: new Set([OTHER_BOOK_ID]),
        }),
      ).toEqual({
        canBorrow: true,
        reason: null,
      });
    });

    it('returns DUPLICATE_ACTIVE_LOAN when the member already holds the book', () => {
      expect(
        getBorrowEligibility({
          bookId: BOOK_ID,
          availableCopies: 0,
          activeCount: 3,
          activeBookIds: new Set([BOOK_ID]),
        }),
      ).toEqual({
        canBorrow: false,
        reason: 'DUPLICATE_ACTIVE_LOAN',
      });
    });

    it('supports array input for activeBookIds', () => {
      expect(
        getBorrowEligibility({
          bookId: BOOK_ID,
          availableCopies: 2,
          activeCount: 1,
          activeBookIds: [BOOK_ID],
        }),
      ).toEqual({
        canBorrow: false,
        reason: 'DUPLICATE_ACTIVE_LOAN',
      });
    });

    it('returns OUT_OF_STOCK when availableCopies is 0', () => {
      expect(
        getBorrowEligibility({
          bookId: BOOK_ID,
          availableCopies: 0,
          activeCount: 0,
        }),
      ).toEqual({
        canBorrow: false,
        reason: 'OUT_OF_STOCK',
      });
    });

    it('returns LOAN_LIMIT_REACHED when activeCount reaches maxConcurrentLoans', () => {
      expect(
        getBorrowEligibility({
          bookId: BOOK_ID,
          availableCopies: 3,
          activeCount: 3,
        }),
      ).toEqual({
        canBorrow: false,
        reason: 'LOAN_LIMIT_REACHED',
      });
    });
  });

  describe('getEarliestDueAt', () => {
    it('returns null when there are no active loans', () => {
      expect(getEarliestDueAt([])).toBeNull();
      expect(
        getEarliestDueAt([
          makeLoan({ status: 'RETURNED', dueAt: '2026-12-10T21:59:59.000Z' }),
        ]),
      ).toBeNull();
    });

    it('returns the earliest dueAt timestamp among active loans', () => {
      const earliest = '2026-12-10T21:59:59.000Z';
      const loans: MemberLoanResponse[] = [
        makeLoan({ id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b71', dueAt: '2026-12-20T21:59:59.000Z' }),
        makeLoan({ id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b72', dueAt: earliest }),
        makeLoan({
          id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b73',
          status: 'RETURNED',
          dueAt: '2026-12-01T21:59:59.000Z',
        }),
      ];

      expect(getEarliestDueAt(loans)).toBe(earliest);
    });
  });
});
