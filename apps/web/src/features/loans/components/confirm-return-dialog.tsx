'use client';

import type { LibrarianLoanResponse, ReturnBookResponse } from '@mini-library/shared/loans';
import { AlertCircle, AlertTriangle, CalendarClock, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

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

import { useReturnBook } from '../hooks/use-return-book';

export interface ConfirmReturnDialogProps {
  loan: LibrarianLoanResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReturnSuccess: (response: ReturnBookResponse) => void;
}

export function ConfirmReturnDialog({
  loan,
  open,
  onOpenChange,
  onReturnSuccess,
}: ConfirmReturnDialogProps) {
  const t = useTranslations('loans');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const { formatDateTime, formatEgp } = useLibraryFormatter();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const returnMutation = useReturnBook();
  const { reset } = returnMutation;

  useEffect(() => {
    if (!open) {
      setErrorMessage(null);
      reset();
    }
  }, [open, loan?.id, reset]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && returnMutation.isPending) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (!loan) {
      return;
    }

    setErrorMessage(null);
    try {
      const response = await returnMutation.mutateAsync(loan.id);
      onReturnSuccess(response);
      onOpenChange(false);
    } catch (error) {
      const resolved = resolveApiError(error, tErrors as unknown as ErrorTranslator);
      setErrorMessage(resolved.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('confirmReturnDialogTitle')}</DialogTitle>
          <DialogDescription>{t('confirmReturnDialogDescription')}</DialogDescription>
        </DialogHeader>

        {loan && (
          <div className="mt-5 space-y-3 rounded-[10px] border border-border-card bg-canvas p-4 text-sm">
            <div>
              <p className="font-heading text-base font-semibold text-heading">{loan.book.title}</p>
              <p className="mt-0.5 text-muted">{t('byAuthor', { author: loan.book.author })}</p>
            </div>

            <div className="flex items-start gap-2.5 border-t border-border-card pt-3 text-body">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium text-heading">{loan.member.fullName}</p>
                <p className="truncate text-xs text-muted">{loan.member.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-border-card pt-3 text-body">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted">{t('dueDateLabel')}</p>
                <p className="font-medium text-heading">{formatDateTime(loan.dueAt)}</p>
              </div>
            </div>

            {loan.isOverdue && (
              <div className="flex items-start gap-2.5 rounded-[10px] border border-destructive-border bg-destructive-surface p-3 text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="font-medium">{t('confirmReturnOverdueWarningTitle')}</p>
                  <p className="text-xs opacity-90">
                    {t('confirmReturnOverdueWarningBody', {
                      days: loan.liveLateDays,
                      amount: formatEgp(loan.liveAccruedFineEgp),
                    })}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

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
              disabled={returnMutation.isPending}
            >
              {tCommon('cancel')}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!loan || returnMutation.isPending}
            onClick={() => void handleConfirm()}
          >
            {returnMutation.isPending ? t('returningBook') : t('confirmReturn')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
