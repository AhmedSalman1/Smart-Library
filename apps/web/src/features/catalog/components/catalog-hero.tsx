'use client';

import { BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { RevealSection } from '@/shared/motion';
import { Badge } from '@/shared/ui';

export interface CatalogHeroProps {
  totalBooks?: number;
}

export function CatalogHero({ totalBooks }: CatalogHeroProps) {
  const t = useTranslations('catalog');

  return (
    <RevealSection className="relative overflow-hidden border-b border-border-card bg-ambient-glow">
      <div className="container-site py-10 sm:py-14">
        <div className="max-w-3xl text-start">
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <Badge variant="neutral">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('heroBadge')}</span>
            </Badge>
            {totalBooks !== undefined && (
              <Badge variant="success">{t('totalTitlesCount', { count: totalBooks })}</Badge>
            )}
          </div>

          <h1 className="font-heading text-3xl font-semibold tracking-tight text-heading sm:text-4xl lg:text-5xl">
            {t('heroTitlePrefix')}{' '}
            <span className="text-gradient-signature">{t('heroTitleHighlight')}</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-body sm:text-lg">
            {t('heroSubtitle')}
          </p>
        </div>
      </div>
    </RevealSection>
  );
}
