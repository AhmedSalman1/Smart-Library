import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type { LoanStatus } from '@mini-library/shared/loans';

import type { LibrarianLoansListFilters, MemberLoansListFilters } from '../api/loans-api';

export interface NormalizedMemberLoansFilters {
  status?: LoanStatus;
  page: number;
  limit: number;
}

export interface NormalizedLibrarianLoansFilters {
  status?: LoanStatus;
  overdueOnly: boolean;
  q?: string;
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

export function normalizeLibrarianLoansFilters(
  filters: LibrarianLoansListFilters = {},
): NormalizedLibrarianLoansFilters {
  const trimmedSearch = filters.q?.trim();
  return {
    ...(filters.status ? { status: filters.status } : {}),
    overdueOnly: Boolean(filters.overdueOnly),
    ...(trimmedSearch ? { q: trimmedSearch } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? LIST_DEFAULT_PAGE_LIMIT,
  };
}

export const loanKeys = {
  all: ['loans'] as const,
  myLists: () => ['loans', 'me'] as const,
  myList: (filters: MemberLoansListFilters = {}) =>
    ['loans', 'me', normalizeMemberLoansFilters(filters)] as const,
  librarianLists: () => ['loans', 'librarian'] as const,
  librarianList: (filters: Record<string, unknown> = {}) =>
    ['loans', 'librarian', filters] as const,
  allList: (filters: LibrarianLoansListFilters = {}) =>
    ['loans', 'librarian', normalizeLibrarianLoansFilters(filters)] as const,
};
