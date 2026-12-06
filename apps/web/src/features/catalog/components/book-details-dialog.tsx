'use client';

import type { BookResponse } from '@mini-library/shared/catalog';
import { AlertCircle, BookOpen, Calendar, Hash, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { ApiError } from '@/shared/api';
import {
  Badge,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
} from '@/shared/ui';
import { resolveApiError, useLibraryFormatter, type ErrorTranslator } from '@/shared/utils';

import { useBook } from '../hooks/use-book';

export interface BookDetailsDialogProps {
  bookId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  renderAction?: (book: BookResponse) => ReactNode;
}

export function BookDetailsDialog({
  bookId,
  open,
  onOpenChange,
  renderAction,
}: BookDetailsDialogProps) {
  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const { formatDate } = useLibraryFormatter();

  const { data, isLoading, isError, error, refetch } = useBook(bookId, open);
  const book = data?.book;

  const isNotFound = error instanceof ApiError && error.code === 'BOOK_NOT_FOUND';
  const resolvedError = isError
    ? resolveApiError(error, tErrors as unknown as ErrorTranslator)
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {isLoading ? (
          <div aria-busy="true" aria-label={tCommon('loading')}>
            <DialogHeader>
              <DialogTitle className="sr-only">{t('detailsTitle')}</DialogTitle>
              <Skeleton className="h-6 w-24 rounded-[50px]" />
              <Skeleton className="mt-2 h-7 w-3/4" />
              <Skeleton className="mt-1.5 h-4 w-1/2" />
            </DialogHeader>
            <div className="mt-6 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        ) : isError || !book ? (
          <div>
            <DialogHeader>
              <DialogTitle>{t('detailsErrorTitle')}</DialogTitle>
              <DialogDescription>
                {resolvedError?.message ?? tErrors('BOOK_NOT_FOUND')}
              </DialogDescription>
            </DialogHeader>
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-[10px] border border-destructive-border bg-destructive-surface p-4 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{resolvedError?.message ?? tErrors('BOOK_NOT_FOUND')}</span>
            </div>
            <DialogFooter>
              {!isNotFound && (
                <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()}>
                  {tCommon('retry')}
                </Button>
              )}
              <DialogClose asChild>
                <Button type="button" variant="primary" size="sm">
                  {tCommon('close')}
                </Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <div>
            <DialogHeader>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{book.category}</Badge>
                <Badge variant={book.availableCopies >= 1 ? 'success' : 'destructive'}>
                  {book.availableCopies >= 1
                    ? t('copiesAvailable', {
                        available: book.availableCopies,
                        total: book.totalCopies,
                      })
                    : t('unavailable')}
                </Badge>
              </div>
              <DialogTitle>{book.title}</DialogTitle>
              <DialogDescription>{t('byAuthor', { author: book.author })}</DialogDescription>
            </DialogHeader>

            <dl className="mt-6 divide-y divide-border-card rounded-[10px] border border-border-card bg-canvas">
              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <dt className="flex items-center gap-2 text-muted">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('availabilityLabel')}</span>
                </dt>
                <dd className="font-medium text-heading">
                  {t('copiesDetail', {
                    available: book.availableCopies,
                    total: book.totalCopies,
                  })}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <dt className="flex items-center gap-2 text-muted">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('categoryLabel')}</span>
                </dt>
                <dd className="font-medium text-heading">{book.category}</dd>
              </div>

              {book.isbn && (
                <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                  <dt className="flex items-center gap-2 text-muted">
                    <Hash className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('isbnLabel')}</span>
                  </dt>
                  <dd className="font-mono text-xs font-medium text-heading" dir="ltr">
                    {book.isbn}
                  </dd>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <dt className="flex items-center gap-2 text-muted">
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('addedOnLabel')}</span>
                </dt>
                <dd className="font-medium text-heading">{formatDate(book.createdAt)}</dd>
              </div>
            </dl>

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary" size="sm">
                  {tCommon('close')}
                </Button>
              </DialogClose>
              {renderAction ? renderAction(book) : null}
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
