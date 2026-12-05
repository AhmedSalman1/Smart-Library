'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listMyFines, type MemberFinesListFilters } from '../api/fines-api';

import { fineKeys, normalizeMemberFinesFilters } from './fine-keys';

export interface UseMyFinesOptions {
  enabled?: boolean;
}

export function useMyFines(
  filters: MemberFinesListFilters = {},
  options: UseMyFinesOptions = {},
) {
  const normalized = normalizeMemberFinesFilters(filters);

  return useQuery({
    queryKey: fineKeys.myList(normalized),
    queryFn: () => listMyFines(normalized),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}
