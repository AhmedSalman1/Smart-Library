'use client';

import type { MemberLoanResponse } from '@mini-library/shared/loans';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Receipt,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Badge, Card } from '@/shared/ui';
import { useLibraryFormatter } from '@/shared/utils';

export interface LoanCardProps {
  loan: MemberLoanResponse;
}

export function LoanCard({ loan }: LoanCardProps) {
  const t = useTranslations('loans');
  const { formatDateTime, formatEgp } = useLibraryFormatter();

  const isReturned = loan.status === 'RETURNED';
  const isOverdueActive = !isReturned && loan.isOverdue;

  const statusBadgeVariant = isReturned
    ? 'neutral'
    : isOverdueActive
      ? 'destructive'
      : 'warning';
  const statusLabel = isReturned
    ? t('returned')
    : isOverdueActive
      ? t('overdue')
      : t('active');

  return (
    <Card
      variant="content"
      className={isOverdueActive ? 'border-destructive-border' : undefined}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{loan.book.category}</Badge>
            <Badge variant={statusBadgeVariant}>{statusLabel}</Badge>
          </div>

          <h3 className="mt-3 font-heading text-lg font-semibold leading-snug text-heading">
            {loan.book.title}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {t('byAuthor', { author: loan.book.author })}
          </p>
        </div>

        {loan.fine && (
          <Link
            href="/my-fines"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-[50px] border border-border-input bg-canvas px-3 py-1.5 text-xs font-medium text-heading transition-colors duration-150 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {loan.fine.status === 'UNPAID'
                ? t('fineUnpaidBadge', { amount: formatEgp(loan.fine.amountEgp) })
                : t('finePaidBadge', { amount: formatEgp(loan.fine.amountEgp) })}
            </span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 rounded-[10px] border border-border-card bg-canvas p-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <div className="min-w-0">
            <dt className="text-xs text-muted">{t('borrowedAtLabel')}</dt>
            <dd className="mt-0.5 font-medium text-heading">{formatDateTime(loan.borrowedAt)}</dd>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <CalendarClock
            className={`mt-0.5 h-4 w-4 shrink-0 ${isOverdueActive ? 'text-destructive' : 'text-muted'}`}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <dt className="text-xs text-muted">{t('dueDate')}</dt>
            <dd
              className={`mt-0.5 font-medium ${isOverdueActive ? 'text-destructive' : 'text-heading'}`}
            >
              {formatDateTime(loan.dueAt)}
            </dd>
          </div>
        </div>

        {loan.returnedAt && (
          <div className="flex items-start gap-2.5">
            <CalendarCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t('returnedAtLabel')}</dt>
              <dd className="mt-0.5 font-medium text-heading">
                {formatDateTime(loan.returnedAt)}
              </dd>
            </div>
          </div>
        )}
      </dl>

      {isOverdueActive && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-destructive-border bg-destructive-surface px-3.5 py-2.5 text-sm text-destructive"
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('overdueLateDays', { days: loan.liveLateDays })}</span>
          </div>
          <span className="font-heading font-semibold">
            {t('liveAccruedFine', { amount: formatEgp(loan.liveAccruedFineEgp) })}
          </span>
        </div>
      )}

      {loan.fine && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            {t('finalizedFineSummary', {
              days: loan.fine.lateDays,
              amount: formatEgp(loan.fine.amountEgp),
            })}
          </span>
          <Badge variant={loan.fine.status === 'UNPAID' ? 'destructive' : 'success'}>
            {loan.fine.status === 'UNPAID' ? t('fineStatusUnpaid') : t('fineStatusPaid')}
          </Badge>
        </div>
      )}
    </Card>
  );
}
