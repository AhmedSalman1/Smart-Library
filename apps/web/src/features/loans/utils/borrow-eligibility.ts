import { MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import type { MemberLoanResponse } from '@mini-library/shared/loans';

export type BorrowDisabledReason =
  | 'OUT_OF_STOCK'
  | 'DUPLICATE_ACTIVE_LOAN'
  | 'LOAN_LIMIT_REACHED';

export interface BorrowEligibilityInput {
  bookId: string;
  availableCopies: number;
  activeCount?: number;
  maxConcurrentLoans?: number;
  activeBookIds?: ReadonlySet<string> | readonly string[];
}

export interface BorrowEligibilityResult {
  canBorrow: boolean;
  reason: BorrowDisabledReason | null;
}

function hasActiveBookId(
  activeBookIds: ReadonlySet<string> | readonly string[] | undefined,
  bookId: string,
): boolean {
  if (!activeBookIds) {
    return false;
  }
  if (Array.isArray(activeBookIds)) {
    return activeBookIds.includes(bookId);
  }
  return (activeBookIds as ReadonlySet<string>).has(bookId);
}

/**
 * Computes client-side UX disabled hints for the Borrow button.
 * Server-side atomic checks in `apps/api` remain the single source of truth.
 */
export function getBorrowEligibility({
  bookId,
  availableCopies,
  activeCount = 0,
  maxConcurrentLoans = MAX_CONCURRENT_LOANS,
  activeBookIds,
}: BorrowEligibilityInput): BorrowEligibilityResult {
  if (hasActiveBookId(activeBookIds, bookId)) {
    return { canBorrow: false, reason: 'DUPLICATE_ACTIVE_LOAN' };
  }

  if (availableCopies < 1) {
    return { canBorrow: false, reason: 'OUT_OF_STOCK' };
  }

  if (activeCount >= maxConcurrentLoans) {
    return { canBorrow: false, reason: 'LOAN_LIMIT_REACHED' };
  }

  return { canBorrow: true, reason: null };
}

/**
 * Returns the earliest `dueAt` ISO timestamp among active loans, or `null` if none exist.
 */
export function getEarliestDueAt(loans: readonly MemberLoanResponse[]): string | null {
  let earliestIso: string | null = null;
  let earliestMs = Number.POSITIVE_INFINITY;

  for (const loan of loans) {
    if (loan.status !== 'ACTIVE') {
      continue;
    }
    const dueMs = Date.parse(loan.dueAt);
    if (!Number.isNaN(dueMs) && dueMs < earliestMs) {
      earliestMs = dueMs;
      earliestIso = loan.dueAt;
    }
  }

  return earliestIso;
}
