'use client';

import type { BookResponse } from '@mini-library/shared/catalog';
import { AlertCircle, BookOpen, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { Button, Skeleton } from '@/shared/ui';
import { cn, resolveApiError, type ErrorTranslator } from '@/shared/utils';

import { BookCard } from './book-card';

const SKELETON_COUNT = 6;

export interface BookListProps {
  books: BookResponse[];
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  error: unknown;
  hasActiveFilters: boolean;
  isGuest?: boolean;
  onViewDetails: (bookId: string) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  renderBookAction?: (book: BookResponse) => ReactNode;
}

export function BookList({
  books,
  isLoading,
  isFetching = false,
  isError,
  error,
  hasActiveFilters,
  isGuest = false,
  onViewDetails,
  onResetFilters,
  onRetry,
  renderBookAction,
}: BookListProps) {
  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label={tCommon('loading')}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <div
            key={index}
            className="flex flex-col justify-between rounded-[10px] border border-border-card bg-surface p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-6 w-24 rounded-[50px]" />
                <Skeleton className="h-6 w-28 rounded-[50px]" />
              </div>
              <Skeleton className="mt-4 h-6 w-4/5" />
              <Skeleton className="mt-2 h-4 w-1/2" />
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-border-card pt-4">
              <Skeleton className="h-9 w-28 rounded-[50px]" />
              <Skeleton className="h-6 w-24 rounded-[50px]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    const resolved = resolveApiError(error, tErrors as unknown as ErrorTranslator);
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-[10px] border border-destructive-border bg-destructive-surface px-6 py-12 text-center"
      >
        <AlertCircle className="h-8 w-8 text-destructive" aria-hidden="true" />
        <h2 className="mt-3 font-heading text-lg font-semibold text-heading">
          {t('loadErrorTitle')}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-body">{resolved.message}</p>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry} className="mt-5">
          {tCommon('retry')}
        </Button>
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[10px] border border-border-card bg-surface px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-[50px] border border-border-card bg-canvas text-muted">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-heading text-lg font-semibold text-heading">
          {t('emptyState')}
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-muted">
          {hasActiveFilters ? t('emptyStateFilteredHint') : t('emptyStateCatalogHint')}
        </p>
        {hasActiveFilters && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onResetFilters}
            className="mt-5"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('resetFilters')}</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-5 transition-opacity duration-150 sm:grid-cols-2 lg:grid-cols-3',
        isFetching && 'opacity-70',
      )}
    >
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          onViewDetails={onViewDetails}
          isGuest={isGuest}
          action={renderBookAction ? renderBookAction(book) : undefined}
        />
      ))}
    </div>
  );
}
