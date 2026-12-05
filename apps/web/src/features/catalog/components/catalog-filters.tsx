'use client';

import { Check, RotateCcw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui';
import { cn } from '@/shared/utils';

const ALL_CATEGORIES_VALUE = '__all__';
const SEARCH_DEBOUNCE_MS = 300;

export interface CatalogFiltersProps {
  search: string;
  category: string;
  availableOnly: boolean;
  categories: string[];
  isCategoriesLoading?: boolean;
  hasActiveFilters: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onAvailableOnlyChange: (value: boolean) => void;
  onReset: () => void;
}

export function CatalogFilters({
  search,
  category,
  availableOnly,
  categories,
  isCategoriesLoading = false,
  hasActiveFilters,
  onSearchChange,
  onCategoryChange,
  onAvailableOnlyChange,
  onReset,
}: CatalogFiltersProps) {
  const t = useTranslations('catalog');
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    const trimmedInput = searchInput.trim();
    const trimmedSearch = search.trim();
    if (trimmedInput === trimmedSearch) {
      return;
    }

    const timer = window.setTimeout(() => {
      onSearchChange(trimmedInput);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput, search, onSearchChange]);

  const handleClearSearch = () => {
    setSearchInput('');
    if (search !== '') {
      onSearchChange('');
    }
  };

  return (
    <section
      aria-label={t('filtersLabel')}
      className="rounded-[10px] border border-border-card bg-surface p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
        <div className="md:col-span-5">
          <Label htmlFor="catalog-search" className="mb-1.5 block text-xs font-medium text-muted">
            {t('searchLabel')}
          </Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              id="catalog-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="pe-9 ps-10"
            />
            {searchInput.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label={t('clearSearch')}
                className="absolute end-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[50px] text-muted transition-colors duration-150 hover:bg-surface-hover hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="md:col-span-3">
          <Label htmlFor="catalog-category" className="mb-1.5 block text-xs font-medium text-muted">
            {t('categoryLabel')}
          </Label>
          <Select
            value={category || ALL_CATEGORIES_VALUE}
            onValueChange={(value) =>
              onCategoryChange(value === ALL_CATEGORIES_VALUE ? '' : value)
            }
            disabled={isCategoriesLoading && categories.length === 0}
          >
            <SelectTrigger id="catalog-category" aria-label={t('categoryLabel')}>
              <SelectValue placeholder={t('allCategories')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES_VALUE}>{t('allCategories')}</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-3 md:col-span-4 md:justify-end">
          <button
            type="button"
            role="switch"
            aria-checked={availableOnly}
            onClick={() => onAvailableOnlyChange(!availableOnly)}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-[10px] border px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25',
              availableOnly
                ? 'border-success-border bg-success-surface text-success'
                : 'border-border-input bg-canvas text-body hover:bg-surface-hover hover:text-heading',
            )}
          >
            <span
              className={cn(
                'inline-flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors duration-150',
                availableOnly
                  ? 'border-success bg-success text-canvas'
                  : 'border-border-input bg-surface',
              )}
              aria-hidden="true"
            >
              {availableOnly && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            <span>{t('availableOnly')}</span>
          </button>

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onReset}
            disabled={!hasActiveFilters}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('resetFilters')}</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
