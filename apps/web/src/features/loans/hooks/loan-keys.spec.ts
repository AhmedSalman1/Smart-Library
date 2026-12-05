import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import { describe, expect, it } from 'vitest';

import {
  loanKeys,
  normalizeLibrarianLoansFilters,
  normalizeMemberLoansFilters,
} from './loan-keys';

describe('loan-keys', () => {
  it('normalizes default member loan filters', () => {
    expect(normalizeMemberLoansFilters()).toEqual({
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });
  });

  it('preserves status, page, and limit when provided', () => {
    expect(
      normalizeMemberLoansFilters({
        status: 'ACTIVE',
        page: 2,
        limit: 10,
      }),
    ).toEqual({
      status: 'ACTIVE',
      page: 2,
      limit: 10,
    });
  });

  it('normalizes librarian loan filters with trimmed search and default pagination', () => {
    expect(normalizeLibrarianLoansFilters()).toEqual({
      overdueOnly: false,
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });

    expect(
      normalizeLibrarianLoansFilters({
        status: 'ACTIVE',
        overdueOnly: true,
        q: '  ali@example.com  ',
        page: 3,
        limit: 15,
      }),
    ).toEqual({
      status: 'ACTIVE',
      overdueOnly: true,
      q: 'ali@example.com',
      page: 3,
      limit: 15,
    });

    expect(normalizeLibrarianLoansFilters({ q: '   ' })).toEqual({
      overdueOnly: false,
      page: 1,
      limit: LIST_DEFAULT_PAGE_LIMIT,
    });
  });

  it('builds stable hierarchical query keys', () => {
    expect(loanKeys.all).toEqual(['loans']);
    expect(loanKeys.myLists()).toEqual(['loans', 'me']);
    expect(loanKeys.myList({ status: 'RETURNED', page: 2 })).toEqual([
      'loans',
      'me',
      { status: 'RETURNED', page: 2, limit: LIST_DEFAULT_PAGE_LIMIT },
    ]);
    expect(loanKeys.librarianLists()).toEqual(['loans', 'librarian']);
    expect(loanKeys.librarianList({ overdueOnly: true })).toEqual([
      'loans',
      'librarian',
      { overdueOnly: true },
    ]);
    expect(loanKeys.allList({ overdueOnly: true, q: ' clean ' })).toEqual([
      'loans',
      'librarian',
      {
        overdueOnly: true,
        q: 'clean',
        page: 1,
        limit: LIST_DEFAULT_PAGE_LIMIT,
      },
    ]);
  });
});
