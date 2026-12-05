'use client';

import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type {
  FineStatus,
  LibrarianFineResponse,
  PayFineResponse,
} from '@mini-library/shared/fines';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { Button, Input, Label } from '@/shared/ui';
import { useLibraryFormatter } from '@/shared/utils';

import { useAllFines } from '../hooks/use-all-fines';

import { ConfirmPayFineDialog } from './confirm-pay-fine-dialog';
import { LibrarianFinesTable } from './librarian-fines-table';

type StatusFilter = 'ALL' | FineStatus;

const SEARCH_DEBOUNCE_MS = 300;

export function LibrarianFinesView() {
  const t = useTranslations('fines');
  const tCommon = useTranslations('common');
  const { formatDateTime, formatEgp } = useLibraryFormatter();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [selectedFine, setSelectedFine] = useState<LibrarianFineResponse | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [lastPaidResult, setLastPaidResult] = useState<PayFineResponse | null>(null);

  useEffect(() => {
    const trimmedInput = searchInput.trim();
    if (trimmedInput === debouncedSearch) {
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmedInput);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, debouncedSearch]);

  const finesQuery = useAllFines({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    q: debouncedSearch || undefined,
    page,
    limit: LIST_DEFAULT_PAGE_LIMIT,
  });

  const hasActiveFilters = debouncedSearch.length > 0 || statusFilter !== 'ALL';

  const handleStatusChange = useCallback((nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus);
    setPage(1);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
    if (debouncedSearch !== '') {
      setDebouncedSearch('');
      setPage(1);
    }
  }, [debouncedSearch]);

  const handleResetFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setPage(1);
  }, []);

  const handleSelectPay = useCallback((fine: LibrarianFineResponse) => {
    setSelectedFine(fine);
    setIsDialogOpen(true);
  }, []);

  const handlePaySuccess = useCallback((response: PayFineResponse) => {
    setLastPaidResult(response);
  }, []);

  const fines = finesQuery.data?.items ?? [];
  const meta = finesQuery.data?.meta;

  const statusOptions: { value: StatusFilter; label: string }[] = [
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
              {t('librarianTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">{t('librarianSubtitle')}</p>
          </div>

          <Button asChild variant="secondary" size="sm" className="self-start sm:self-auto">
            <Link href="/librarian/loans">
              <span>{t('manageReturnsLink')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {lastPaidResult && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-[10px] border border-success-border bg-success-surface p-4 text-sm text-success"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-medium">
                  {t('paySuccessBannerTitle', {
                    amount: formatEgp(lastPaidResult.fine.amountEgp),
                    member: lastPaidResult.fine.member.fullName,
                  })}
                </p>
                <p className="text-xs opacity-90">
                  {lastPaidResult.fine.paidAt
                    ? t('paySuccessBannerDescriptionWithDate', {
                        title: lastPaidResult.fine.book.title,
                        paidAt: formatDateTime(lastPaidResult.fine.paidAt),
                      })
                    : t('paySuccessBannerDescription', {
                        title: lastPaidResult.fine.book.title,
                      })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastPaidResult(null)}
              aria-label={tCommon('close')}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[50px] text-success transition-colors duration-150 hover:bg-surface/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <section
          aria-label={t('librarianFiltersLabel')}
          className="rounded-[10px] border border-border-card bg-surface p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <Label
                  htmlFor="librarian-fines-search"
                  className="mb-1.5 block text-xs font-medium text-muted"
                >
                  {t('searchLabel')}
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="librarian-fines-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder={t('librarianSearchPlaceholder')}
                    className="pe-9 ps-10"
                  />
                  {searchInput.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label={t('clearSearch')}
                      className="absolute end-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[50px] text-muted transition-colors duration-150 hover:bg-surface-hover hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleResetFilters}
                  disabled={!hasActiveFilters}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('resetFilters')}</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-card pt-3">
              <div
                role="group"
                aria-label={t('filterByStatusLabel')}
                className="inline-flex flex-wrap items-center gap-2"
              >
                {statusOptions.map((option) => {
                  const isSelected = statusFilter === option.value;
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      size="sm"
                      variant={isSelected ? 'primary' : 'secondary'}
                      aria-pressed={isSelected}
                      onClick={() => handleStatusChange(option.value)}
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
          </div>
        </section>

        <LibrarianFinesTable
          fines={fines}
          isLoading={finesQuery.isLoading}
          isFetching={finesQuery.isFetching && !finesQuery.isLoading}
          isError={finesQuery.isError}
          error={finesQuery.error}
          isFiltered={hasActiveFilters}
          onSelectPay={handleSelectPay}
          onResetFilters={handleResetFilters}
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

        <ConfirmPayFineDialog
          fine={selectedFine}
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onPaySuccess={handlePaySuccess}
        />
      </div>
    </main>
  );
}
