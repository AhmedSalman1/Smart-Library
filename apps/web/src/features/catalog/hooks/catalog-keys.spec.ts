import { CATALOG_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import { describe, expect, it } from 'vitest';

import {
  catalogKeys,
  isDefaultCatalogFilters,
  normalizeCatalogFilters,
} from './catalog-keys';

describe('catalogKeys', () => {
  it('exposes stable root, lists, categories, and detail keys', () => {
    expect(catalogKeys.all).toEqual(['catalog']);
    expect(catalogKeys.lists()).toEqual(['catalog', 'list']);
    expect(catalogKeys.categories()).toEqual(['catalog', 'categories']);
    expect(catalogKeys.detail('book-1')).toEqual(['catalog', 'detail', 'book-1']);
  });

  it('normalizes equivalent empty and default list filters to the same key', () => {
    const emptyKey = catalogKeys.list({});
    const blankKey = catalogKeys.list({
      q: '   ',
      category: '',
      availableOnly: false,
      page: 1,
      limit: CATALOG_DEFAULT_PAGE_LIMIT,
    });

    expect(emptyKey).toEqual(blankKey);
    expect(emptyKey).toEqual([
      'catalog',
      'list',
      { page: 1, limit: CATALOG_DEFAULT_PAGE_LIMIT },
    ]);
  });

  it('produces distinct keys for active filters and pagination', () => {
    const key = catalogKeys.list({
      q: '  Dune ',
      category: ' Sci-Fi ',
      availableOnly: true,
      page: 3,
      limit: 24,
    });

    expect(key).toEqual([
      'catalog',
      'list',
      {
        q: 'Dune',
        category: 'Sci-Fi',
        availableOnly: true,
        page: 3,
        limit: 24,
      },
    ]);
  });

  it('identifies default catalog filters accurately', () => {
    expect(isDefaultCatalogFilters()).toBe(true);
    expect(isDefaultCatalogFilters({ q: ' ', page: 1 })).toBe(true);
    expect(isDefaultCatalogFilters({ q: 'Clean' })).toBe(false);
    expect(isDefaultCatalogFilters({ category: 'History' })).toBe(false);
    expect(isDefaultCatalogFilters({ availableOnly: true })).toBe(false);
    expect(isDefaultCatalogFilters({ page: 2 })).toBe(false);
  });

  it('normalizes filters with defaults', () => {
    expect(normalizeCatalogFilters({ q: '  hello ' })).toEqual({
      q: 'hello',
      page: 1,
      limit: CATALOG_DEFAULT_PAGE_LIMIT,
    });
  });
});
