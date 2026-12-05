'use client';

import type { MemberFineResponse } from '@mini-library/shared/fines';
import { AlertCircle, ArrowRight, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button, Card, Skeleton } from '@/shared/ui';
import { resolveApiError, type ErrorTranslator } from '@/shared/utils';

import { MemberFineCard } from './member-fine-card';

export interface MemberFinesListProps {
  fines: readonly MemberFineResponse[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  isFiltered: boolean;
  onResetFilter: () => void;
  onRetry: () => void;
}

function FineCardSkeleton() {
  return (
    <Card variant="content" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-20 rounded-[50px]" />
          <Skeleton className="h-6 w-24 rounded-[50px]" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <Skeleton className="h-16 w-full" />
    </Card>
  );
}

export function MemberFinesList({
  fines,
  isLoading,
  isFetching,
  isError,
  error,
  isFiltered,
  onResetFilter,
  onRetry,
}: MemberFinesListProps) {
  const t = useTranslations('fines');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={tCommon('loading')}>
        <FineCardSkeleton />
        <FineCardSkeleton />
        <FineCardSkeleton />
      </div>
    );
  }

  if (isError) {
    const resolved = resolveApiError(error, tErrors as unknown as ErrorTranslator);
    return (
      <Card
        variant="content"
        role="alert"
        className="flex flex-col items-center justify-center gap-4 border-destructive-border bg-destructive-surface py-10 text-center text-destructive"
      >
        <AlertCircle className="h-8 w-8" aria-hidden="true" />
        <div className="max-w-md space-y-1">
          <h2 className="font-heading text-lg font-semibold">{t('loadErrorTitle')}</h2>
          <p className="text-sm">{resolved.message}</p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          {tCommon('retry')}
        </Button>
      </Card>
    );
  }

  if (fines.length === 0) {
    return (
      <Card
        variant="content"
        className="flex flex-col items-center justify-center gap-4 py-12 text-center"
      >
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border-card bg-canvas text-muted">
          <Receipt className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="max-w-md space-y-1">
          <h2 className="font-heading text-lg font-semibold text-heading">
            {isFiltered ? t('emptyFilteredTitle') : t('emptyState')}
          </h2>
          <p className="text-sm text-muted">
            {isFiltered ? t('emptyFilteredHint') : t('emptyStateHint')}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {isFiltered && (
            <Button type="button" variant="secondary" size="sm" onClick={onResetFilter}>
              {t('showAllFines')}
            </Button>
          )}
          <Button asChild variant="primary" size="sm">
            <Link href="/my-loans">
              <span>{t('viewMyLoans')}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div
      className={`space-y-4 transition-opacity duration-150 ${isFetching ? 'opacity-65' : 'opacity-100'}`}
    >
      {fines.map((fine) => (
        <MemberFineCard key={fine.id} fine={fine} />
      ))}
    </div>
  );
}
