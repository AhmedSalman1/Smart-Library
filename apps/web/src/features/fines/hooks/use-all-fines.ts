'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listAllFines, type LibrarianFinesListFilters } from '../api/fines-api';

import { fineKeys, normalizeLibrarianFinesFilters } from './fine-keys';

export interface UseAllFinesOptions {
  enabled?: boolean;
}

export function useAllFines(
  filters: LibrarianFinesListFilters = {},
  options: UseAllFinesOptions = {},
) {
  const normalized = normalizeLibrarianFinesFilters(filters);

  return useQuery({
    queryKey: fineKeys.allList(normalized),
    queryFn: () => listAllFines(normalized),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}
