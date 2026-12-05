import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import { describe, expect, it } from 'vitest';

import {
  fineKeys,
  normalizeLibrarianFinesFilters,
  normalizeMemberFinesFilters,
} from './fine-keys';

describe('fine-keys', () => {
  it('normalizes default member fine filters', () => {
    expect(normalizeMemberFinesFilters()).toEqual({
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });
  });

  it('preserves status, page, and limit when provided', () => {
    expect(
      normalizeMemberFinesFilters({
        status: 'UNPAID',
        page: 2,
        limit: 10,
      }),
    ).toEqual({
      status: 'UNPAID',
      page: 2,
      limit: 10,
    });
  });

  it('normalizes librarian fine filters with trimmed search and default pagination', () => {
    expect(normalizeLibrarianFinesFilters()).toEqual({
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });

    expect(
      normalizeLibrarianFinesFilters({
        status: 'UNPAID',
        q: '  ali  ',
        page: 2,
        limit: 15,
      }),
    ).toEqual({
      status: 'UNPAID',
      q: 'ali',
      page: 2,
      limit: 15,
    });

    expect(normalizeLibrarianFinesFilters({ q: '   ' })).toEqual({
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });
  });

  it('builds stable hierarchical query keys', () => {
    expect(fineKeys.all).toEqual(['fines']);
    expect(fineKeys.myLists()).toEqual(['fines', 'me']);
    expect(fineKeys.myList({ status: 'PAID', page: 2 })).toEqual([
      'fines',
      'me',
      { status: 'PAID', page: 2, limit: LIST_DEFAULT_PAGE_LIMIT },
    ]);
    expect(fineKeys.librarianLists()).toEqual(['fines', 'librarian']);
    expect(fineKeys.librarianList({ status: 'UNPAID', q: 'ali' })).toEqual([
      'fines',
      'librarian',
      { status: 'UNPAID', q: 'ali' },
    ]);
    expect(fineKeys.allList({ status: 'UNPAID', q: ' ali ' })).toEqual([
      'fines',
      'librarian',
      {
        status: 'UNPAID',
        q: 'ali',
        page: 1,
        limit: LIST_DEFAULT_PAGE_LIMIT,
      },
    ]);
  });
});
