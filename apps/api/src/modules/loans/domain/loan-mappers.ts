import type { LibrarianLoanResponse, MemberLoanResponse } from '@mini-library/shared/loans';
import type { Prisma } from '../../../generated/prisma/client.js';
import { evaluateLoanOverdueStatus } from './loan-rules.js';

export const MEMBER_LOAN_SELECT = {
  id: true,
  status: true,
  borrowedAt: true,
  dueAt: true,
  returnedAt: true,
  returnedByLibrarianId: true,
  book: {
    select: {
      id: true,
      title: true,
      author: true,
      category: true,
    },
  },
  fine: {
    select: {
      id: true,
      lateDays: true,
      amountEgp: true,
      status: true,
    },
  },
} satisfies Prisma.LoanSelect;

export const LIBRARIAN_LOAN_SELECT = {
  ...MEMBER_LOAN_SELECT,
  member: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
} satisfies Prisma.LoanSelect;

export type MemberLoanRecord = Prisma.LoanGetPayload<{
  select: typeof MEMBER_LOAN_SELECT;
}>;

export type LibrarianLoanRecord = Prisma.LoanGetPayload<{
  select: typeof LIBRARIAN_LOAN_SELECT;
}>;

export function toMemberLoanResponse(
  record: MemberLoanRecord,
  nowUtc: Date = new Date(),
): MemberLoanResponse {
  const overdue = evaluateLoanOverdueStatus(
    { status: record.status, dueAt: record.dueAt },
    nowUtc,
  );

  return {
    id: record.id,
    status: record.status,
    borrowedAt: record.borrowedAt.toISOString(),
    dueAt: record.dueAt.toISOString(),
    returnedAt: record.returnedAt ? record.returnedAt.toISOString() : null,
    returnedByLibrarianId: record.returnedByLibrarianId,
    isOverdue: overdue.isOverdue,
    liveLateDays: overdue.liveLateDays,
    liveAccruedFineEgp: overdue.liveAccruedFineEgp,
    book: {
      id: record.book.id,
      title: record.book.title,
      author: record.book.author,
      category: record.book.category,
    },
    fine: record.fine
      ? {
          id: record.fine.id,
          lateDays: record.fine.lateDays,
          amountEgp: record.fine.amountEgp,
          status: record.fine.status,
        }
      : null,
  };
}

export function toLibrarianLoanResponse(
  record: LibrarianLoanRecord,
  nowUtc: Date = new Date(),
): LibrarianLoanResponse {
  return {
    ...toMemberLoanResponse(record, nowUtc),
    member: {
      id: record.member.id,
      fullName: record.member.fullName,
      email: record.member.email,
    },
  };
}
