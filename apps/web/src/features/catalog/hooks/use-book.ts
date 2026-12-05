'use client';

import { useQuery } from '@tanstack/react-query';

import { getBook } from '../api/catalog-api';

import { catalogKeys } from './catalog-keys';

export function useBook(id: string | null, enabled = true) {
  return useQuery({
    queryKey: catalogKeys.detail(id ?? ''),
    queryFn: () => getBook(id as string),
    enabled: Boolean(id) && enabled,
  });
}
