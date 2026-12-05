import { CATALOG_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';

import type { CatalogListFilters } from '../api/catalog-api';

export interface NormalizedCatalogFilters {
  q?: string;
  category?: string;
  availableOnly?: true;
  page: number;
  limit: number;
}

export function normalizeCatalogFilters(
  filters: CatalogListFilters = {},
): NormalizedCatalogFilters {
  const q = filters.q?.trim();
  const category = filters.category?.trim();

  return {
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    ...(filters.availableOnly === true ? { availableOnly: true as const } : {}),
    page: filters.page ?? 1,
    limit: filters.limit ?? CATALOG_DEFAULT_PAGE_LIMIT,
  };
}

export function isDefaultCatalogFilters(filters: CatalogListFilters = {}): boolean {
  const normalized = normalizeCatalogFilters(filters);
  return (
    normalized.q === undefined &&
    normalized.category === undefined &&
    normalized.availableOnly === undefined &&
    normalized.page === 1 &&
    normalized.limit === CATALOG_DEFAULT_PAGE_LIMIT
  );
}

export const catalogKeys = {
  all: ['catalog'] as const,
  lists: () => ['catalog', 'list'] as const,
  list: (filters: CatalogListFilters = {}) =>
    ['catalog', 'list', normalizeCatalogFilters(filters)] as const,
  categories: () => ['catalog', 'categories'] as const,
  details: () => ['catalog', 'detail'] as const,
  detail: (id: string) => ['catalog', 'detail', id] as const,
};
