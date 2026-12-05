'use client';

import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type { FineStatus } from '@mini-library/shared/fines';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { Button } from '@/shared/ui';

import { useMyFines } from '../hooks/use-my-fines';

import { FinesSummary } from './fines-summary';
import { MemberFinesList } from './member-fines-list';

type StatusFilter = 'ALL' | FineStatus;

export function MyFinesView() {
  const t = useTranslations('fines');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const finesQuery = useMyFines({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    page,
    limit: LIST_DEFAULT_PAGE_LIMIT,
  });

  const handleFilterChange = useCallback((nextFilter: StatusFilter) => {
    setStatusFilter(nextFilter);
    setPage(1);
  }, []);

  const fines = finesQuery.data?.items ?? [];
  const meta = finesQuery.data?.meta;
  const summary = finesQuery.data?.summary;

  const filterOptions: { value: StatusFilter; label: string }[] = [
    { value: 'ALL', label: t('filterAll') },
    { value: 'UNPAID', label: t('unpaid') },
    { value: 'PAID', label: t('paid') },
  ];

  return (
    <main className="min-h-full bg-canvas pb-16">
      <div className="container-site space-y-6 pt-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight text-heading">
              {t('myFinesTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">{t('subtitle')}</p>
          </div>

          <Button asChild variant="secondary" size="sm" className="self-start sm:self-auto">
            <Link href="/my-loans">
              <span>{t('viewMyLoans')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <FinesSummary summary={summary} isLoading={finesQuery.isLoading} />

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

          {meta && !finesQuery.isError && (
            <p className="text-sm text-muted">
              {t('resultsCount', { count: meta.totalItems })}
            </p>
          )}
        </div>

        <MemberFinesList
          fines={fines}
          isLoading={finesQuery.isLoading}
          isFetching={finesQuery.isFetching && !finesQuery.isLoading}
          isError={finesQuery.isError}
          error={finesQuery.error}
          isFiltered={statusFilter !== 'ALL'}
          onResetFilter={() => handleFilterChange('ALL')}
          onRetry={() => void finesQuery.refetch()}
        />

        {meta && !finesQuery.isError && meta.totalPages > 1 && (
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
                disabled={meta.page <= 1 || finesQuery.isFetching}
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
                disabled={meta.page >= meta.totalPages || finesQuery.isFetching}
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
