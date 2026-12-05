import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type { FineStatus } from '@mini-library/shared/fines';

import type { LibrarianFinesListFilters, MemberFinesListFilters } from '../api/fines-api';

export interface NormalizedMemberFinesFilters {
  status?: FineStatus;
  page: number;
  limit: number;
}

export interface NormalizedLibrarianFinesFilters {
  status?: FineStatus;
  q?: string;
  page: number;
  limit: number;
}

export function normalizeMemberFinesFilters(
  filters: MemberFinesListFilters = {},
): NormalizedMemberFinesFilters {
  return {
    ...(filters.status ? { status: filters.status } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? LIST_DEFAULT_PAGE_LIMIT,
  };
}

export function normalizeLibrarianFinesFilters(
  filters: LibrarianFinesListFilters = {},
): NormalizedLibrarianFinesFilters {
  const trimmedSearch = filters.q?.trim();
  return {
    ...(filters.status ? { status: filters.status } : {}),
    ...(trimmedSearch ? { q: trimmedSearch } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? LIST_DEFAULT_PAGE_LIMIT,
  };
}

export const fineKeys = {
  all: ['fines'] as const,
  myLists: () => ['fines', 'me'] as const,
  myList: (filters: MemberFinesListFilters = {}) =>
    ['fines', 'me', normalizeMemberFinesFilters(filters)] as const,
  librarianLists: () => ['fines', 'librarian'] as const,
  librarianList: (filters: Record<string, unknown> = {}) =>
    ['fines', 'librarian', filters] as const,
  allList: (filters: LibrarianFinesListFilters = {}) =>
    ['fines', 'librarian', normalizeLibrarianFinesFilters(filters)] as const,
};
