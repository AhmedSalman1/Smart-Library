'use client';

import { LIST_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';
import type {
  LibrarianLoanResponse,
  LoanStatus,
  ReturnBookResponse,
} from '@mini-library/shared/loans';
import {
  ArrowRight,
  Check,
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
import { cn, useLibraryFormatter } from '@/shared/utils';

import { useAllLoans } from '../hooks/use-all-loans';

import { ConfirmReturnDialog } from './confirm-return-dialog';
import { LibrarianReturnsTable } from './librarian-returns-table';

type StatusFilter = 'ALL' | LoanStatus;

const SEARCH_DEBOUNCE_MS = 300;

export function LibrarianLoansView() {
  const t = useTranslations('loans');
  const tCommon = useTranslations('common');
  const { formatEgp } = useLibraryFormatter();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [selectedLoan, setSelectedLoan] = useState<LibrarianLoanResponse | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [lastReturnResult, setLastReturnResult] = useState<ReturnBookResponse | null>(null);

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

  const loansQuery = useAllLoans({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    overdueOnly: overdueOnly || undefined,
    q: debouncedSearch || undefined,
    page,
    limit: LIST_DEFAULT_PAGE_LIMIT,
  });

  const hasActiveFilters =
    debouncedSearch.length > 0 || statusFilter !== 'ALL' || overdueOnly;

  const handleStatusChange = useCallback((nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus);
    setPage(1);
  }, []);

  const handleOverdueToggle = useCallback(() => {
    setOverdueOnly((prev) => !prev);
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
    setOverdueOnly(false);
    setPage(1);
  }, []);

  const handleSelectReturn = useCallback((loan: LibrarianLoanResponse) => {
    setSelectedLoan(loan);
    setIsDialogOpen(true);
  }, []);

  const handleReturnSuccess = useCallback((response: ReturnBookResponse) => {
    setLastReturnResult(response);
  }, []);

  const loans = loansQuery.data?.items ?? [];
  const meta = loansQuery.data?.meta;

  const statusOptions: { value: StatusFilter; label: string }[] = [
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
              {t('librarianTitle')}
            </h1>
            <p className="mt-1.5 text-sm text-muted">{t('librarianSubtitle')}</p>
          </div>

          <Button asChild variant="secondary" size="sm" className="self-start sm:self-auto">
            <Link href="/librarian/fines">
              <span>{t('manageFinesLink')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {lastReturnResult && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-[10px] border border-success-border bg-success-surface p-4 text-sm text-success"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="font-medium">
                  {t('returnSuccessBannerTitle', {
                    title: lastReturnResult.loan.book.title,
                  })}
                </p>
                <p className="text-xs opacity-90">
                  {lastReturnResult.fine
                    ? t('returnSuccessWithFine', {
                        member: lastReturnResult.loan.member.fullName,
                        days: lastReturnResult.fine.lateDays,
                        amount: formatEgp(lastReturnResult.fine.amountEgp),
                      })
                    : t('returnSuccessOnTime', {
                        member: lastReturnResult.loan.member.fullName,
                      })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastReturnResult(null)}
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
              <div className="lg:col-span-6">
                <Label
                  htmlFor="librarian-loans-search"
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
                    id="librarian-loans-search"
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

              <div className="flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end">
                <button
                  type="button"
                  role="switch"
                  aria-checked={overdueOnly}
                  onClick={handleOverdueToggle}
                  className={cn(
                    'inline-flex h-10 items-center gap-2 rounded-[10px] border px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
                    overdueOnly
                      ? 'border-destructive-border bg-destructive-surface text-destructive'
                      : 'border-border-input bg-canvas text-body hover:bg-surface-hover hover:text-heading',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors duration-150',
                      overdueOnly
                        ? 'border-destructive bg-destructive text-canvas'
                        : 'border-border-input bg-surface',
                    )}
                    aria-hidden="true"
                  >
                    {overdueOnly && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span>{t('overdueOnlyFilter')}</span>
                </button>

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

              {meta && !loansQuery.isError && (
                <p className="text-sm text-muted">
                  {t('resultsCount', { count: meta.totalItems })}
                </p>
              )}
            </div>
          </div>
        </section>

        <LibrarianReturnsTable
          loans={loans}
          isLoading={loansQuery.isLoading}
          isFetching={loansQuery.isFetching && !loansQuery.isLoading}
          isError={loansQuery.isError}
          error={loansQuery.error}
          isFiltered={hasActiveFilters}
          onSelectReturn={handleSelectReturn}
          onResetFilters={handleResetFilters}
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

        <ConfirmReturnDialog
          loan={selectedLoan}
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onReturnSuccess={handleReturnSuccess}
        />
      </div>
    </main>
  );
}
