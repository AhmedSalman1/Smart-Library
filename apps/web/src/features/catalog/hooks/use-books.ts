'use client';

import type { PaginatedBooksResponse } from '@mini-library/shared/catalog';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { listBooks, type CatalogListFilters } from '../api/catalog-api';

import { catalogKeys, isDefaultCatalogFilters, normalizeCatalogFilters } from './catalog-keys';

export function useBooks(
  filters: CatalogListFilters = {},
  initialData?: PaginatedBooksResponse,
) {
  const normalized = normalizeCatalogFilters(filters);
  const canUseInitialData = initialData !== undefined && isDefaultCatalogFilters(normalized);

  return useQuery({
    queryKey: catalogKeys.list(normalized),
    queryFn: () => listBooks(normalized),
    placeholderData: keepPreviousData,
    initialData: canUseInitialData ? initialData : undefined,
  });
}
