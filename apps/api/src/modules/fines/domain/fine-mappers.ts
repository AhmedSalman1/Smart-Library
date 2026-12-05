import type { LibrarianFineResponse, MemberFineResponse } from '@mini-library/shared/fines';
import type { Prisma } from '../../../generated/prisma/client.js';

export const MEMBER_FINE_SELECT = {
  id: true,
  loanId: true,
  lateDays: true,
  amountEgp: true,
  status: true,
  paidAt: true,
  paidByLibrarianId: true,
  createdAt: true,
  loan: {
    select: {
      book: {
        select: {
          id: true,
          title: true,
          author: true,
        },
      },
    },
  },
} satisfies Prisma.FineSelect;

export const LIBRARIAN_FINE_SELECT = {
  id: true,
  loanId: true,
  lateDays: true,
  amountEgp: true,
  status: true,
  paidAt: true,
  paidByLibrarianId: true,
  createdAt: true,
  member: {
    select: {
      id: true,
      fullName: true,
      email: true,
    },
  },
  loan: {
    select: {
      id: true,
      borrowedAt: true,
      dueAt: true,
      returnedAt: true,
      book: {
        select: {
          id: true,
          title: true,
          author: true,
        },
      },
    },
  },
} satisfies Prisma.FineSelect;

export type MemberFineRecord = Prisma.FineGetPayload<{
  select: typeof MEMBER_FINE_SELECT;
}>;

export type LibrarianFineRecord = Prisma.FineGetPayload<{
  select: typeof LIBRARIAN_FINE_SELECT;
}>;

export function toMemberFineResponse(record: MemberFineRecord): MemberFineResponse {
  return {
    id: record.id,
    loanId: record.loanId,
    lateDays: record.lateDays,
    amountEgp: record.amountEgp,
    status: record.status,
    paidAt: record.paidAt ? record.paidAt.toISOString() : null,
    paidByLibrarianId: record.paidByLibrarianId,
    createdAt: record.createdAt.toISOString(),
    book: {
      id: record.loan.book.id,
      title: record.loan.book.title,
      author: record.loan.book.author,
    },
  };
}

export function toLibrarianFineResponse(record: LibrarianFineRecord): LibrarianFineResponse {
  return {
    ...toMemberFineResponse(record),
    member: {
      id: record.member.id,
      fullName: record.member.fullName,
      email: record.member.email,
    },
    loan: {
      id: record.loan.id,
      borrowedAt: record.loan.borrowedAt.toISOString(),
      dueAt: record.loan.dueAt.toISOString(),
      returnedAt: record.loan.returnedAt ? record.loan.returnedAt.toISOString() : null,
    },
  };
}
