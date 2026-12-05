'use client';

import type { CategoriesResponse, PaginatedBooksResponse } from '@mini-library/shared/catalog';
import { MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import { useMemo } from 'react';

import { useAuth } from '@/features/auth';
import { CatalogView } from '@/features/catalog';
import { BorrowButton, useMyLoans } from '@/features/loans';

export interface CatalogWithBorrowingProps {
  initialBooks?: PaginatedBooksResponse;
  initialCategories?: CategoriesResponse;
}

export function CatalogWithBorrowing({
  initialBooks,
  initialCategories,
}: CatalogWithBorrowingProps) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const isMember = !isAuthLoading && user?.role === 'MEMBER';

  const activeLoansQuery = useMyLoans(
    {
      status: 'ACTIVE',
      page: 1,
      limit: MAX_CONCURRENT_LOANS,
    },
    { enabled: isMember },
  );

  const activeCount = activeLoansQuery.data?.summary.activeCount ?? 0;
  const maxConcurrentLoans =
    activeLoansQuery.data?.summary.maxConcurrentLoans ?? MAX_CONCURRENT_LOANS;

  const activeBookIds = useMemo(
    () => new Set((activeLoansQuery.data?.items ?? []).map((loan) => loan.book.id)),
    [activeLoansQuery.data?.items],
  );

  return (
    <CatalogView
      initialBooks={initialBooks}
      initialCategories={initialCategories}
      renderBookAction={
        isMember
          ? (book) => (
              <BorrowButton
                book={book}
                activeCount={activeCount}
                maxConcurrentLoans={maxConcurrentLoans}
                activeBookIds={activeBookIds}
              />
            )
          : undefined
      }
    />
  );
}
