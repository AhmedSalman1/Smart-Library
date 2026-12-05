import { FINE_PER_DAY_EGP, LOAN_DURATION_DAYS } from '@mini-library/shared/common';
import type { LoanStatus } from '@mini-library/shared/loans';
import {
  calculateDueAt,
  calculateLateDays,
  isLoanOverdue,
} from '../../../common/time/cairo-time.js';

export interface LoanOverdueInput {
  readonly status: LoanStatus;
  readonly dueAt: Date;
}

export interface LoanOverdueEvaluation {
  readonly isOverdue: boolean;
  readonly liveLateDays: number;
  readonly liveAccruedFineEgp: number;
}

/**
 * Computes the loan due timestamp in UTC:
 * 23:59:59.999 Africa/Cairo on the 14th calendar day after borrowedAtUtc.
 */
export function computeLoanDueDate(borrowedAtUtc: Date): Date {
  return calculateDueAt(borrowedAtUtc, LOAN_DURATION_DAYS);
}

/**
 * Dynamically evaluates overdue status, live late days, and live accrued fine (EGP)
 * for a loan at the given UTC reference instant.
 * Returns zeroed values for RETURNED loans or on-time ACTIVE loans.
 */
export function evaluateLoanOverdueStatus(
  loan: LoanOverdueInput,
  nowUtc: Date = new Date(),
): LoanOverdueEvaluation {
  if (loan.status !== 'ACTIVE' || !isLoanOverdue(loan.dueAt, nowUtc)) {
    return {
      isOverdue: false,
      liveLateDays: 0,
      liveAccruedFineEgp: 0,
    };
  }

  const liveLateDays = calculateLateDays(loan.dueAt, nowUtc);

  return {
    isOverdue: true,
    liveLateDays,
    liveAccruedFineEgp: liveLateDays * FINE_PER_DAY_EGP,
  };
}
