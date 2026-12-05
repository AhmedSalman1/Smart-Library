'use client';

import type { CategoriesResponse } from '@mini-library/shared/catalog';
import { useQuery } from '@tanstack/react-query';

import { listCategories } from '../api/catalog-api';

import { catalogKeys } from './catalog-keys';

export function useCategories(initialData?: CategoriesResponse) {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: listCategories,
    initialData,
    staleTime: 5 * 60_000,
  });
}
