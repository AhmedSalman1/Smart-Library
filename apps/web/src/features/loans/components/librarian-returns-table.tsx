'use client';

import type { LibrarianLoanResponse } from '@mini-library/shared/loans';
import { AlertCircle, BookOpenCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge, Button, Skeleton } from '@/shared/ui';
import { cn, resolveApiError, useLibraryFormatter, type ErrorTranslator } from '@/shared/utils';

export interface LibrarianReturnsTableProps {
  loans: LibrarianLoanResponse[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  isFiltered: boolean;
  onSelectReturn: (loan: LibrarianLoanResponse) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

const SKELETON_ROWS = 5;

export function LibrarianReturnsTable({
  loans,
  isLoading,
  isFetching,
  isError,
  error,
  isFiltered,
  onSelectReturn,
  onResetFilters,
  onRetry,
}: LibrarianReturnsTableProps) {
  const t = useTranslations('loans');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const { formatDateTime, formatEgp } = useLibraryFormatter();

  if (isLoading) {
    return (
      <div
        className="overflow-hidden rounded-[10px] border border-border-card bg-surface"
        aria-busy="true"
        aria-label={tCommon('loading')}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-start">
            <thead>
              <tr className="border-b border-border-card">
                <th className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted">
                  {t('tableColBook')}
                </th>
                <th className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted">
                  {t('tableColMember')}
                </th>
                <th className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted">
                  {t('tableColDates')}
                </th>
                <th className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted">
                  {t('tableColStatus')}
                </th>
                <th className="px-4 py-3.5 text-end text-sm font-medium uppercase tracking-wider text-muted">
                  {t('tableColAction')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-card">
              {Array.from({ length: SKELETON_ROWS }).map((_, index) => (
                <tr key={index}>
                  <td className="px-4 py-4">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="mt-2 h-3.5 w-28" />
                  </td>
                  <td className="px-4 py-4">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="mt-2 h-3.5 w-40" />
                  </td>
                  <td className="px-4 py-4">
                    <Skeleton className="h-3.5 w-36" />
                    <Skeleton className="mt-2 h-3.5 w-36" />
                  </td>
                  <td className="px-4 py-4">
                    <Skeleton className="h-6 w-24 rounded-[50px]" />
                  </td>
                  <td className="px-4 py-4 text-end">
                    <Skeleton className="ms-auto h-8 w-28 rounded-[50px]" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (isError) {
    const resolved = resolveApiError(error, tErrors as unknown as ErrorTranslator);

    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center gap-4 rounded-[10px] border border-destructive-border bg-destructive-surface px-6 py-12 text-center"
      >
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-destructive-border bg-surface text-destructive">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-1">
          <h2 className="font-heading text-lg font-semibold text-heading">
            {t('librarianLoadErrorTitle')}
          </h2>
          <p className="text-sm text-destructive">{resolved.message}</p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tCommon('retry')}</span>
        </Button>
      </div>
    );
  }

  if (loans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-[10px] border border-border-card bg-surface px-6 py-14 text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border-card bg-canvas text-muted">
          <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-1.5">
          <h2 className="font-heading text-lg font-semibold text-heading">
            {isFiltered ? t('librarianEmptyFilteredTitle') : t('librarianEmptyTitle')}
          </h2>
          <p className="text-sm text-muted">
            {isFiltered ? t('librarianEmptyFilteredHint') : t('librarianEmptyHint')}
          </p>
        </div>
        {isFiltered && (
          <Button type="button" variant="secondary" size="sm" onClick={onResetFilters}>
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
        'overflow-hidden rounded-[10px] border border-border-card bg-surface transition-opacity duration-150',
        isFetching && 'opacity-70',
      )}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-start">
          <thead>
            <tr className="border-b border-border-card">
              <th
                scope="col"
                className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted"
              >
                {t('tableColBook')}
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted"
              >
                {t('tableColMember')}
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted"
              >
                {t('tableColDates')}
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-start text-sm font-medium uppercase tracking-wider text-muted"
              >
                {t('tableColStatus')}
              </th>
              <th
                scope="col"
                className="px-4 py-3.5 text-end text-sm font-medium uppercase tracking-wider text-muted"
              >
                {t('tableColAction')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-card text-sm text-body">
            {loans.map((loan) => {
              const isReturned = loan.status === 'RETURNED';
              const isOverdue = !isReturned && loan.isOverdue;

              return (
                <tr
                  key={loan.id}
                  className="transition-colors duration-150 hover:bg-surface-hover"
                >
                  <td className="px-4 py-4 align-top">
                    <p className="font-heading font-semibold text-heading">{loan.book.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {t('byAuthor', { author: loan.book.author })}
                    </p>
                  </td>

                  <td className="px-4 py-4 align-top">
                    <p className="font-medium text-heading">{loan.member.fullName}</p>
                    <p className="mt-0.5 text-xs text-muted">{loan.member.email}</p>
                  </td>

                  <td className="px-4 py-4 align-top">
                    <div className="space-y-1 text-xs">
                      <p>
                        <span className="text-muted">{t('borrowedAtLabel')}: </span>
                        <span className="font-medium text-body">
                          {formatDateTime(loan.borrowedAt)}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted">{t('dueDateLabel')}: </span>
                        <span
                          className={cn(
                            'font-medium',
                            isOverdue ? 'text-destructive' : 'text-heading',
                          )}
                        >
                          {formatDateTime(loan.dueAt)}
                        </span>
                      </p>
                    </div>
                  </td>

                  <td className="px-4 py-4 align-top">
                    <div className="flex flex-col items-start gap-1.5">
                      {isReturned ? (
                        <>
                          <Badge variant="neutral">{t('returned')}</Badge>
                          {loan.returnedAt && (
                            <span className="text-xs text-muted">
                              {t('returnedAtLabel')}: {formatDateTime(loan.returnedAt)}
                            </span>
                          )}
                          {loan.fine && (
                            <span className="text-xs text-muted">
                              {loan.fine.status === 'PAID'
                                ? t('finePaidBadge', { amount: formatEgp(loan.fine.amountEgp) })
                                : t('fineUnpaidBadge', { amount: formatEgp(loan.fine.amountEgp) })}
                            </span>
                          )}
                        </>
                      ) : isOverdue ? (
                        <>
                          <Badge variant="destructive">{t('overdue')}</Badge>
                          <span className="text-xs font-medium text-destructive">
                            {t('overdueLateDays', { days: loan.liveLateDays })}
                          </span>
                          <span className="text-xs text-destructive">
                            {t('liveAccruedFine', { amount: formatEgp(loan.liveAccruedFineEgp) })}
                          </span>
                        </>
                      ) : (
                        <Badge variant="warning">{t('active')}</Badge>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-4 text-end align-top">
                    {isReturned ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                        <span>{t('returnedActionLabel')}</span>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => onSelectReturn(loan)}
                      >
                        {t('confirmReturn')}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
