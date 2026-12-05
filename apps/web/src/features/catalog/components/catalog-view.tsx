'use client';

import type {
  BookResponse,
  CategoriesResponse,
  PaginatedBooksResponse,
} from '@mini-library/shared/catalog';
import { CATALOG_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import { useTranslations } from 'next-intl';
import { useCallback, useState, type ReactNode } from 'react';

import { useAuth } from '@/features/auth';

import { useBooks } from '../hooks/use-books';
import { useCategories } from '../hooks/use-categories';

import { BookDetailsDialog } from './book-details-dialog';
import { BookList } from './book-list';
import { CatalogFilters } from './catalog-filters';
import { CatalogHero } from './catalog-hero';
import { CatalogPagination } from './catalog-pagination';

export interface CatalogViewProps {
  initialBooks?: PaginatedBooksResponse;
  initialCategories?: CategoriesResponse;
  renderBookAction?: (book: BookResponse) => ReactNode;
}

export function CatalogView({
  initialBooks,
  initialCategories,
  renderBookAction,
}: CatalogViewProps) {
  const t = useTranslations('catalog');
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);

  const booksQuery = useBooks(
    {
      q: search || undefined,
      category: category || undefined,
      availableOnly: availableOnly || undefined,
      page,
      limit: CATALOG_DEFAULT_PAGE_LIMIT,
    },
    initialBooks,
  );

  const categoriesQuery = useCategories(initialCategories);

  const hasActiveFilters = search.length > 0 || category.length > 0 || availableOnly;

  const handleSearchChange = useCallback((nextSearch: string) => {
    setSearch(nextSearch);
    setPage(1);
  }, []);

  const handleCategoryChange = useCallback((nextCategory: string) => {
    setCategory(nextCategory);
    setPage(1);
  }, []);

  const handleAvailableOnlyChange = useCallback((nextAvailableOnly: boolean) => {
    setAvailableOnly(nextAvailableOnly);
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setCategory('');
    setAvailableOnly(false);
    setPage(1);
  }, []);

  const books = booksQuery.data?.items ?? [];
  const meta = booksQuery.data?.meta;
  const categories = categoriesQuery.data?.categories ?? [];
  const isGuest = !isAuthLoading && !isAuthenticated;

  return (
    <main className="min-h-full bg-canvas pb-16">
      <CatalogHero totalBooks={initialBooks?.meta.totalItems ?? meta?.totalItems} />

      <div className="container-site mt-8 space-y-6">
        <CatalogFilters
          search={search}
          category={category}
          availableOnly={availableOnly}
          categories={categories}
          isCategoriesLoading={categoriesQuery.isLoading}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={handleSearchChange}
          onCategoryChange={handleCategoryChange}
          onAvailableOnlyChange={handleAvailableOnlyChange}
          onReset={handleResetFilters}
        />

        {meta && !booksQuery.isError && (
          <div className="flex items-center justify-between text-sm text-muted">
            <p>{t('resultsCount', { count: meta.totalItems })}</p>
          </div>
        )}

        <BookList
          books={books}
          isLoading={booksQuery.isLoading}
          isFetching={booksQuery.isFetching && !booksQuery.isLoading}
          isError={booksQuery.isError}
          error={booksQuery.error}
          hasActiveFilters={hasActiveFilters}
          isGuest={isGuest}
          onViewDetails={setSelectedBookId}
          onResetFilters={handleResetFilters}
          onRetry={() => void booksQuery.refetch()}
          renderBookAction={renderBookAction}
        />

        {meta && !booksQuery.isError && (
          <CatalogPagination
            page={meta.page}
            totalPages={meta.totalPages}
            totalItems={meta.totalItems}
            isDisabled={booksQuery.isFetching}
            onPageChange={setPage}
          />
        )}
      </div>

      <BookDetailsDialog
        bookId={selectedBookId}
        open={selectedBookId !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setSelectedBookId(null);
          }
        }}
        renderAction={renderBookAction}
      />
    </main>
  );
}
