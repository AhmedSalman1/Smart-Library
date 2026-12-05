'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/shared/ui';

export interface CatalogPaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  isDisabled?: boolean;
  onPageChange: (page: number) => void;
}

export function CatalogPagination({
  page,
  totalPages,
  totalItems,
  isDisabled = false,
  onPageChange,
}: CatalogPaginationProps) {
  const t = useTranslations('catalog');

  if (totalPages <= 1) {
    return null;
  }

  const canGoPrevious = page > 1 && !isDisabled;
  const canGoNext = page < totalPages && !isDisabled;

  return (
    <nav
      aria-label={t('paginationLabel')}
      className="flex flex-col items-center justify-between gap-3 rounded-[10px] border border-border-card bg-surface px-4 py-3 sm:flex-row"
    >
      <p className="text-sm text-muted">
        {t('paginationSummary', { page, totalPages, totalItems })}
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canGoPrevious}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t('previousPage')}</span>
        </Button>

        <span className="px-2 text-sm font-medium text-heading">
          {t('pageIndicator', { page, totalPages })}
        </span>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canGoNext}
          onClick={() => onPageChange(page + 1)}
        >
          <span>{t('nextPage')}</span>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
