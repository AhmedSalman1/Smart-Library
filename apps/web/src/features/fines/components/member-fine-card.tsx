'use client';

import type { MemberFineResponse } from '@mini-library/shared/fines';
import { Calendar, CalendarCheck2, Clock, Receipt } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge, Card } from '@/shared/ui';
import { useLibraryFormatter } from '@/shared/utils';

export interface MemberFineCardProps {
  fine: MemberFineResponse;
}

export function MemberFineCard({ fine }: MemberFineCardProps) {
  const t = useTranslations('fines');
  const { formatDate, formatDateTime, formatEgp } = useLibraryFormatter();

  const isUnpaid = fine.status === 'UNPAID';

  return (
    <Card
      variant="content"
      className={isUnpaid ? 'border-destructive-border' : undefined}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isUnpaid ? 'destructive' : 'success'}>
              {isUnpaid ? t('unpaid') : t('paid')}
            </Badge>
            <Badge variant="neutral">
              {t('lateDaysBadge', { days: fine.lateDays })}
            </Badge>
          </div>

          <h3 className="mt-3 font-heading text-lg font-semibold leading-snug text-heading">
            {fine.book.title}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {t('byAuthor', { author: fine.book.author })}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <span className="text-xs text-muted">{t('fineAmountLabel')}</span>
          <p
            className={`font-heading text-2xl font-bold tracking-tight ${
              isUnpaid ? 'text-destructive' : 'text-heading'
            }`}
          >
            {formatEgp(fine.amountEgp)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 rounded-[10px] border border-border-card bg-canvas p-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div className="min-w-0">
            <dt className="text-xs text-muted">{t('lateDaysLabel')}</dt>
            <dd className="mt-0.5 font-medium text-heading">
              {t('lateDaysValue', { days: fine.lateDays })}
            </dd>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div className="min-w-0">
            <dt className="text-xs text-muted">{t('createdAtLabel')}</dt>
            <dd className="mt-0.5 font-medium text-heading">{formatDate(fine.createdAt)}</dd>
          </div>
        </div>

        {fine.paidAt ? (
          <div className="flex items-start gap-2.5">
            <CalendarCheck2
              className="mt-0.5 h-4 w-4 shrink-0 text-success"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t('paidAtLabel')}</dt>
              <dd className="mt-0.5 font-medium text-heading">
                {formatDateTime(fine.paidAt)}
              </dd>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5">
            <Receipt
              className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t('settlementLabel')}</dt>
              <dd className="mt-0.5 font-medium text-destructive">
                {t('settlementPendingDesk')}
              </dd>
            </div>
          </div>
        )}
      </dl>
    </Card>
  );
}
