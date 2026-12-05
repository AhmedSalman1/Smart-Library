import {
  CategoriesResponseSchema,
  PaginatedBooksResponseSchema,
  type CategoriesResponse,
  type PaginatedBooksResponse,
} from '@mini-library/shared/catalog';
import { CATALOG_DEFAULT_PAGE_LIMIT } from '@mini-library/shared/common';

import { buildBooksQueryString } from './catalog-api';

const SSR_FETCH_TIMEOUT_MS = 3000;

function getApiBaseUrl(): string {
  return (process.env.API_BASE_URL ?? 'http://localhost:3001').replace(/\/$/, '');
}

async function fetchInitialBooks(): Promise<PaginatedBooksResponse | undefined> {
  try {
    const qs = buildBooksQueryString({ page: 1, limit: CATALOG_DEFAULT_PAGE_LIMIT });
    const response = await fetch(`${getApiBaseUrl()}/api/books?${qs}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return undefined;
    }

    const payload: unknown = await response.json();
    const parsed = PaginatedBooksResponseSchema.safeParse(payload);
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

async function fetchInitialCategories(): Promise<CategoriesResponse | undefined> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/api/books/categories`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return undefined;
    }

    const payload: unknown = await response.json();
    const parsed = CategoriesResponseSchema.safeParse(payload);
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export interface InitialCatalogData {
  initialBooks?: PaginatedBooksResponse;
  initialCategories?: CategoriesResponse;
}

export async function fetchInitialCatalogData(): Promise<InitialCatalogData> {
  const [initialBooks, initialCategories] = await Promise.all([
    fetchInitialBooks(),
    fetchInitialCategories(),
  ]);

  return { initialBooks, initialCategories };
}
