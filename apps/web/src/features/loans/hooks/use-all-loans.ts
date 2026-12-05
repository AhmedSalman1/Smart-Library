'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listAllLoans, type LibrarianLoansListFilters } from '../api/loans-api';

import { loanKeys, normalizeLibrarianLoansFilters } from './loan-keys';

export interface UseAllLoansOptions {
  enabled?: boolean;
}

export function useAllLoans(
  filters: LibrarianLoansListFilters = {},
  options: UseAllLoansOptions = {},
) {
  const normalized = normalizeLibrarianLoansFilters(filters);

  return useQuery({
    queryKey: loanKeys.allList(normalized),
    queryFn: () => listAllLoans(normalized),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}
