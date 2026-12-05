'use client';

import type { BookResponse } from '@mini-library/shared/catalog';
import { ArrowRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { MotionCard } from '@/shared/motion';
import { Badge, Button } from '@/shared/ui';

export interface BookCardProps {
  book: BookResponse;
  onViewDetails: (bookId: string) => void;
  isGuest?: boolean;
  action?: ReactNode;
}

export function BookCard({ book, onViewDetails, isGuest = false, action }: BookCardProps) {
  const t = useTranslations('catalog');
  const tCommon = useTranslations('common');

  const isAvailable = book.availableCopies >= 1;

  return (
    <MotionCard className="flex h-full flex-col justify-between p-5 text-start">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="neutral">{book.category}</Badge>
          <Badge variant={isAvailable ? 'success' : 'destructive'}>
            {isAvailable
              ? t('copiesAvailable', {
                  available: book.availableCopies,
                  total: book.totalCopies,
                })
              : t('unavailable')}
          </Badge>
        </div>

        <h2 className="mt-4 line-clamp-2 font-heading text-lg font-semibold leading-snug text-heading">
          {book.title}
        </h2>

        <p className="mt-1.5 text-sm text-muted">
          {t('byAuthor', { author: book.author })}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-border-card pt-4">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onViewDetails(book.id)}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tCommon('viewDetails')}</span>
        </Button>

        {action !== undefined ? (
          action
        ) : isGuest ? (
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-[50px] px-2.5 py-1.5 text-xs font-medium text-muted transition-colors duration-150 hover:bg-surface-hover hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
          >
            <span>{t('signInToBorrow')}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </MotionCard>
  );
}
