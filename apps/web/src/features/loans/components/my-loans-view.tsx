'use client';

import { LIST_DEFAULT_PAGE_LIMIT, MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import type { LoanStatus } from '@mini-library/shared/loans';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { RevealSection } from '@/shared/motion';
import { Button, Card, Skeleton } from '@/shared/ui';
import { useLibraryFormatter } from '@/shared/utils';

import { useMyLoans } from '../hooks/use-my-loans';
import { getEarliestDueAt } from '../utils/borrow-eligibility';

import { ActiveLoansList } from './active-loans-list';

type StatusFilter = 'ALL' | LoanStatus;

export function MyLoansView() {
  const t = useTranslations('loans');
  const { formatDateTime } = useLibraryFormatter();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const loansQuery = useMyLoans({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    page,
    limit: LIST_DEFAULT_PAGE_LIMIT,
  });

  // Fetch up to MAX_CONCURRENT_LOANS active loans so Next Due Date stays accurate across tabs.
  const activeLoansQuery = useMyLoans({
    status: 'ACTIVE',
    page: 1,
    limit: MAX_CONCURRENT_LOANS,
  });

  const handleFilterChange = useCallback((nextFilter: StatusFilter) => {
    setStatusFilter(nextFilter);
    setPage(1);
  }, []);

  const summary = loansQuery.data?.summary ?? activeLoansQuery.data?.summary;
  const activeCount = summary?.activeCount ?? 0;
  const maxConcurrentLoans = summary?.maxConcurrentLoans ?? MAX_CONCURRENT_LOANS;
  const overdueCount = summary?.overdueCount ?? 0;

  const earliestDueAt = getEarliestDueAt(activeLoansQuery.data?.items ?? []);
  const isKpiLoading = loansQuery.isLoading && activeLoansQuery.isLoading;

  const loans = loansQuery.data?.items ?? [];
  const meta = loansQuery.data?.meta;

  const filterOptions: { value: StatusFilter; label: string }[] = [
    { value: 'ALL', label: t('filterAll') },
    { value: 'ACTIVE', label: t('active') },
    { value: 'RETURNED', label: t('returned') },
  ];

  return (
    <main className="min-h-full bg-canvas pb-16">
      <div className="container-site space-y-6 pt-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-heading">
              {t('title')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">{t('subtitle')}</p>
          </div>

          <Button asChild variant="secondary" size="sm" className="self-start sm:self-auto">
            <Link href="/">
              <span>{t('browseCatalog')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <RevealSection aria-label={t('summaryLabel')}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card variant="feature" className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2 text-sm text-muted">
                <span>{t('kpiActiveLoans')}</span>
                <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
              </div>
              {isKpiLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <p className="font-heading text-3xl font-bold tracking-tight text-heading">
                  {t('activeCountRatio', { active: activeCount, max: maxConcurrentLoans })}
                </p>
              )}
              <p className="text-xs text-muted">
                {t('kpiActiveLoansHint', { max: maxConcurrentLoans })}
              </p>
            </Card>

            <Card variant="feature" className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2 text-sm text-muted">
                <span>{t('kpiNextDueDate')}</span>
                <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
              </div>
              {activeLoansQuery.isLoading ? (
                <Skeleton className="h-9 w-40" />
              ) : earliestDueAt ? (
                <p className="font-heading text-xl font-semibold text-heading">
                  {formatDateTime(earliestDueAt)}
                </p>
              ) : (
                <p className="font-heading text-xl font-semibold text-muted">
                  {t('noUpcomingDueDate')}
                </p>
              )}
              <p className="text-xs text-muted">{t('cairoTimezoneNote')}</p>
            </Card>

            <Card
              variant="feature"
              className={`flex flex-col justify-between gap-3 ${
                overdueCount > 0 ? 'border-destructive-border bg-destructive-surface' : ''
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 text-sm ${
                  overdueCount > 0 ? 'text-destructive' : 'text-muted'
                }`}
              >
                <span>{t('kpiOverdueLoans')}</span>
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              </div>
              {isKpiLoading ? (
                <Skeleton className="h-9 w-16" />
              ) : (
                <p
                  className={`font-heading text-3xl font-bold tracking-tight ${
                    overdueCount > 0 ? 'text-destructive' : 'text-heading'
                  }`}
                >
                  {overdueCount}
                </p>
              )}
              <p className={`text-xs ${overdueCount > 0 ? 'text-destructive' : 'text-muted'}`}>
                {overdueCount > 0 ? t('overdueBorrowingBlockedHint') : t('noOverdueHint')}
              </p>
            </Card>
          </div>
        </RevealSection>

        {overdueCount > 0 && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[10px] border border-destructive-border bg-destructive-surface p-4 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-medium">{t('overdueBannerTitle')}</p>
              <p className="text-xs opacity-90">{t('overdueBannerDescription')}</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label={t('filterByStatusLabel')}
            className="inline-flex flex-wrap items-center gap-2"
          >
            {filterOptions.map((option) => {
              const isSelected = statusFilter === option.value;
              return (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={isSelected ? 'primary' : 'secondary'}
                  aria-pressed={isSelected}
                  onClick={() => handleFilterChange(option.value)}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>

          {meta && !loansQuery.isError && (
            <p className="text-sm text-muted">
              {t('resultsCount', { count: meta.totalItems })}
            </p>
          )}
        </div>

        <ActiveLoansList
          loans={loans}
          isLoading={loansQuery.isLoading}
          isFetching={loansQuery.isFetching && !loansQuery.isLoading}
          isError={loansQuery.isError}
          error={loansQuery.error}
          isFiltered={statusFilter !== 'ALL'}
          onResetFilter={() => handleFilterChange('ALL')}
          onRetry={() => void loansQuery.refetch()}
        />

        {meta && !loansQuery.isError && meta.totalPages > 1 && (
          <nav
            aria-label={t('paginationLabel')}
            className="flex flex-col items-center justify-between gap-3 rounded-[10px] border border-border-card bg-surface px-4 py-3 sm:flex-row"
          >
            <p className="text-sm text-muted">
              {t('paginationSummary', {
                page: meta.page,
                totalPages: meta.totalPages,
                totalItems: meta.totalItems,
              })}
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={meta.page <= 1 || loansQuery.isFetching}
                onClick={() => setPage(meta.page - 1)}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                <span>{t('previousPage')}</span>
              </Button>

              <span className="px-2 text-sm font-medium text-heading">
                {t('pageIndicator', { page: meta.page, totalPages: meta.totalPages })}
              </span>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={meta.page >= meta.totalPages || loansQuery.isFetching}
                onClick={() => setPage(meta.page + 1)}
              >
                <span>{t('nextPage')}</span>
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </div>
    </main>
  );
}
