'use client';

import type { LibrarianFineResponse, PayFineResponse } from '@mini-library/shared/fines';
import { AlertCircle, Banknote, BookOpen, User } from 'lucide-react';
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

import { usePayFine } from '../hooks/use-pay-fine';

export interface ConfirmPayFineDialogProps {
  fine: LibrarianFineResponse | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPaySuccess: (response: PayFineResponse) => void;
}

export function ConfirmPayFineDialog({
  fine,
  open,
  onOpenChange,
  onPaySuccess,
}: ConfirmPayFineDialogProps) {
  const t = useTranslations('fines');
  const tCommon = useTranslations('common');
  const tErrors = useTranslations('errors');
  const { formatEgp } = useLibraryFormatter();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const payFineMutation = usePayFine();
  const { reset } = payFineMutation;

  useEffect(() => {
    if (!open) {
      setErrorMessage(null);
      reset();
    }
  }, [open, fine?.id, reset]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && payFineMutation.isPending) {
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleConfirm = async () => {
    if (!fine) {
      return;
    }

    setErrorMessage(null);
    try {
      const response = await payFineMutation.mutateAsync(fine.id);
      onPaySuccess(response);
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
          <DialogTitle>{t('confirmPayDialogTitle')}</DialogTitle>
          <DialogDescription>{t('confirmPayDialogDescription')}</DialogDescription>
        </DialogHeader>

        {fine && (
          <div className="mt-5 space-y-3 rounded-[10px] border border-border-card bg-canvas p-4 text-sm">
            <div className="flex items-start gap-2.5 text-body">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-medium text-heading">{fine.member.fullName}</p>
                <p className="truncate text-xs text-muted">{fine.member.email}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 border-t border-border-card pt-3 text-body">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-heading font-semibold text-heading">{fine.book.title}</p>
                <p className="text-xs text-muted">{t('byAuthor', { author: fine.book.author })}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border-card pt-3">
              <div className="flex items-center gap-2 text-body">
                <Banknote className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span>{t('lateDaysValue', { days: fine.lateDays })}</span>
              </div>
              <span className="font-heading text-lg font-bold text-heading">
                {formatEgp(fine.amountEgp)}
              </span>
            </div>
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
              disabled={payFineMutation.isPending}
            >
              {tCommon('cancel')}
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!fine || payFineMutation.isPending}
            onClick={() => void handleConfirm()}
          >
            {payFineMutation.isPending ? t('markingPaid') : t('markPaid')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
