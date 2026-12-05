import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type { FineStatus } from '@mini-library/shared/fines';

import type { MemberFinesListFilters } from '../api/fines-api';

export interface NormalizedMemberFinesFilters {
  status?: FineStatus;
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

export const fineKeys = {
  all: ['fines'] as const,
  myLists: () => ['fines', 'me'] as const,
  myList: (filters: MemberFinesListFilters = {}) =>
    ['fines', 'me', normalizeMemberFinesFilters(filters)] as const,
  // Reserved namespaces for Librarian fine queries (TASK-014)
  librarianLists: () => ['fines', 'librarian'] as const,
  librarianList: (filters: Record<string, unknown> = {}) =>
    ['fines', 'librarian', filters] as const,
};
