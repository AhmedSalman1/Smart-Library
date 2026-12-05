'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listMyLoans, type MemberLoansListFilters } from '../api/loans-api';

import { loanKeys, normalizeMemberLoansFilters } from './loan-keys';

export interface UseMyLoansOptions {
  enabled?: boolean;
}

export function useMyLoans(
  filters: MemberLoansListFilters = {},
  options: UseMyLoansOptions = {},
) {
  const normalized = normalizeMemberLoansFilters(filters);

  return useQuery({
    queryKey: loanKeys.myList(normalized),
    queryFn: () => listMyLoans(normalized),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}
