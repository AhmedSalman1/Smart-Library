import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type { LoanStatus } from '@mini-library/shared/loans';

import type { MemberLoansListFilters } from '../api/loans-api';

export interface NormalizedMemberLoansFilters {
  status?: LoanStatus;
  page: number;
  limit: number;
}

export function normalizeMemberLoansFilters(
  filters: MemberLoansListFilters = {},
): NormalizedMemberLoansFilters {
  return {
    ...(filters.status ? { status: filters.status } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? LIST_DEFAULT_PAGE_LIMIT,
  };
}

export const loanKeys = {
  all: ['loans'] as const,
  myLists: () => ['loans', 'me'] as const,
  myList: (filters: MemberLoansListFilters = {}) =>
    ['loans', 'me', normalizeMemberLoansFilters(filters)] as const,
  // Reserved namespaces for Librarian loan queries (TASK-014)
  librarianLists: () => ['loans', 'librarian'] as const,
  librarianList: (filters: Record<string, unknown> = {}) =>
    ['loans', 'librarian', filters] as const,
};
