import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import { describe, expect, it } from 'vitest';

import { loanKeys, normalizeMemberLoansFilters } from './loan-keys';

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
  });
});
