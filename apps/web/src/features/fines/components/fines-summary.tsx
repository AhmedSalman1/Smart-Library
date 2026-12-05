'use client';

import { FINE_PER_DAY_EGP } from '@mini-library/shared/common';
import type { MemberFinesSummary } from '@mini-library/shared/fines';
import { AlertTriangle, Banknote, Receipt, Scale } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { RevealSection } from '@/shared/motion';
import { Card, Skeleton } from '@/shared/ui';
import { useLibraryFormatter } from '@/shared/utils';

export interface FinesSummaryProps {
  summary?: MemberFinesSummary;
  isLoading: boolean;
}

export function FinesSummary({ summary, isLoading }: FinesSummaryProps) {
  const t = useTranslations('fines');
  const { formatEgp } = useLibraryFormatter();

  const unpaidCount = summary?.unpaidCount ?? 0;
  const totalUnpaidEgp = summary?.totalUnpaidEgp ?? 0;
  const hasUnpaidBalance = totalUnpaidEgp > 0;
  const hasUnpaidFines = unpaidCount > 0;

  return (
    <div className="space-y-4">
      <RevealSection aria-label={t('summaryLabel')}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card
            variant="feature"
            className={`flex flex-col justify-between gap-3 ${
              hasUnpaidBalance ? 'border-destructive-border bg-destructive-surface' : ''
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 text-sm ${
                hasUnpaidBalance ? 'text-destructive' : 'text-muted'
              }`}
            >
              <span>{t('kpiTotalUnpaid')}</span>
              <Banknote className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            {isLoading ? (
              <Skeleton className="h-9 w-28" />
            ) : (
              <p
                className={`font-heading text-3xl font-bold tracking-tight ${
                  hasUnpaidBalance ? 'text-destructive' : 'text-heading'
                }`}
              >
                {formatEgp(totalUnpaidEgp)}
              </p>
            )}
            <p className={`text-xs ${hasUnpaidBalance ? 'text-destructive' : 'text-muted'}`}>
              {hasUnpaidBalance ? t('kpiTotalUnpaidDueHint') : t('kpiTotalUnpaidClearHint')}
            </p>
          </Card>

          <Card
            variant="feature"
            className={`flex flex-col justify-between gap-3 ${
              hasUnpaidFines ? 'border-destructive-border bg-destructive-surface' : ''
            }`}
          >
            <div
              className={`flex items-center justify-between gap-2 text-sm ${
                hasUnpaidFines ? 'text-destructive' : 'text-muted'
              }`}
            >
              <span>{t('kpiUnpaidCount')}</span>
              <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : (
              <p
                className={`font-heading text-3xl font-bold tracking-tight ${
                  hasUnpaidFines ? 'text-destructive' : 'text-heading'
                }`}
              >
                {unpaidCount}
              </p>
            )}
            <p className={`text-xs ${hasUnpaidFines ? 'text-destructive' : 'text-muted'}`}>
              {hasUnpaidFines ? t('kpiUnpaidCountBlockedHint') : t('kpiUnpaidCountClearHint')}
            </p>
          </Card>

          <Card variant="feature" className="flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2 text-sm text-muted">
              <span>{t('kpiFineRate')}</span>
              <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
            </div>
            <p className="font-heading text-2xl font-bold tracking-tight text-heading">
              {t('fineRateValue', { rate: formatEgp(FINE_PER_DAY_EGP) })}
            </p>
            <p className="text-xs text-muted">{t('fineRatePolicyHint')}</p>
          </Card>
        </div>
      </RevealSection>

      {hasUnpaidFines && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[10px] border border-destructive-border bg-destructive-surface p-4 text-sm text-destructive"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-medium">{t('unpaidBannerTitle')}</p>
            <p className="text-xs opacity-90">
              {t('unpaidBannerDescription', {
                count: unpaidCount,
                amount: formatEgp(totalUnpaidEgp),
              })}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
