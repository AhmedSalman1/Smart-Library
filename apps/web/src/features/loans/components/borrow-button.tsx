'use client';

import type { BookResponse } from '@mini-library/shared/catalog';
import { LOAN_DURATION_DAYS, MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import type { MemberLoanResponse } from '@mini-library/shared/loans';
import { AlertCircle, ArrowRight, BookMarked, CalendarClock, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { useAuth } from '@/features/auth';
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui';
import { resolveApiError, useLibraryFormatter, type ErrorTranslator } from '@/shared/utils';

import { useBorrowBook } from '../hooks/use-borrow-book';
import { getBorrowEligibility, type BorrowDisabledReason } from '../utils/borrow-eligibility';

export interface BorrowButtonProps {
  book: Pick<BookResponse, 'id' | 'title' | 'author' | 'availableCopies'>;
  activeCount?: number;
  maxConcurrentLoans?: number;
  activeBookIds?: ReadonlySet<string> | readonly string[];
  size?: 'sm' | 'md' | 'lg';
  onBorrowSuccess?: (loan: MemberLoanResponse) => void;
}

function getDisabledLabelKey(reason: BorrowDisabledReason): string {
  switch (reason) {
    case 'DUPLICATE_ACTIVE_LOAN':
      return 'alreadyBorrowed';
    case 'LOAN_LIMIT_REACHED':
      return 'limitReached';
    case 'OUT_OF_STOCK':
      return 'outOfStock';
  }
}

function getDisabledHintKey(reason: BorrowDisabledReason): string {
  switch (reason) {
    case 'DUPLICATE_ACTIVE_LOAN':
      return 'alreadyBorrowedHint';
    case 'LOAN_LIMIT_REACHED':
      return 'limitReachedHint';
    case 'OUT_OF_STOCK':
      return 'outOfStockHint';
  }
}

export function BorrowButton({
  book,
  activeCount = 0,
  maxConcurrentLoans = MAX_CONCURRENT_LOANS,
  activeBookIds,
  size = 'sm',
  onBorrowSuccess,
}: BorrowButtonProps) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const t = useTranslations('loans');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const { formatDateTime } = useLibraryFormatter();

  const [open, setOpen] = useState(false);
  const [borrowedLoan, setBorrowedLoan] = useState<MemberLoanResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const borrowMutation = useBorrowBook();

  if (isAuthLoading || user?.role !== 'MEMBER') {
    return null;
  }

  const eligibility = getBorrowEligibility({
    bookId: book.id,
    availableCopies: book.availableCopies,
    activeCount,
    maxConcurrentLoans,
    activeBookIds,
  });

  const disabledLabel = eligibility.reason ? t(getDisabledLabelKey(eligibility.reason)) : null;
  const disabledHint = eligibility.reason
    ? t(getDisabledHintKey(eligibility.reason), { max: maxConcurrentLoans })
    : undefined;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && borrowMutation.isPending) {
      return;
    }
    setOpen(nextOpen);
    if (!nextOpen) {
      setErrorMessage(null);
      setBorrowedLoan(null);
      borrowMutation.reset();
    }
  };

  const handleConfirmBorrow = async () => {
    setErrorMessage(null);
    try {
      const response = await borrowMutation.mutateAsync({ bookId: book.id });
      setBorrowedLoan(response.loan);
      onBorrowSuccess?.(response.loan);
    } catch (error) {
      const resolved = resolveApiError(error, tErrors as unknown as ErrorTranslator);
      setErrorMessage(resolved.message);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="primary"
        size={size}
        disabled={!eligibility.canBorrow}
        title={disabledHint}
        aria-label={disabledHint ?? t('borrowBookAria', { title: book.title })}
        onClick={() => setOpen(true)}
      >
        <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{disabledLabel ?? t('borrowBook')}</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          {borrowedLoan ? (
            <div>
              <DialogHeader>
                <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-success-border bg-success-surface text-success">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <DialogTitle>{t('borrowSuccessTitle')}</DialogTitle>
                <DialogDescription>
                  {t('borrowSuccessDescription', { title: borrowedLoan.book.title })}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 rounded-[10px] border border-success-border bg-success-surface p-4 text-sm text-success">
                <div className="flex items-center gap-2 font-medium">
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('dueDateLabel')}</span>
                </div>
                <p className="mt-1 font-heading text-base font-semibold">
                  {formatDateTime(borrowedLoan.dueAt)}
                </p>
                <p className="mt-1 text-xs opacity-90">{t('cairoTimezoneNote')}</p>
              </div>

              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="secondary" size="sm">
                    {tCommon('close')}
                  </Button>
                </DialogClose>
                <Button asChild variant="primary" size="sm">
                  <Link href="/my-loans" onClick={() => handleOpenChange(false)}>
                    <span>{t('viewMyLoans')}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div>
              <DialogHeader>
                <DialogTitle>{t('confirmBorrowTitle')}</DialogTitle>
                <DialogDescription>{t('confirmBorrowDescription')}</DialogDescription>
              </DialogHeader>

              <div className="mt-5 space-y-3 rounded-[10px] border border-border-card bg-canvas p-4 text-sm">
                <div>
                  <p className="font-heading text-base font-semibold text-heading">{book.title}</p>
                  <p className="mt-0.5 text-muted">{t('byAuthor', { author: book.author })}</p>
                </div>

                <div className="flex items-start gap-2.5 border-t border-border-card pt-3 text-body">
                  <CalendarClock
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                    aria-hidden="true"
                  />
                  <span>{t('loanDurationRule', { days: LOAN_DURATION_DAYS })}</span>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-destructive-border bg-destructive-surface p-3.5 text-sm text-destructive"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <DialogFooter>
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={borrowMutation.isPending}
                  >
                    {tCommon('cancel')}
                  </Button>
                </DialogClose>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={borrowMutation.isPending}
                  onClick={() => void handleConfirmBorrow()}
                >
                  {borrowMutation.isPending ? t('borrowing') : t('confirmBorrowAction')}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
