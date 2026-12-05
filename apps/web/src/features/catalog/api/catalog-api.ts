import type {
  BookDetailsResponse,
  BookFilterQuery,
  CategoriesResponse,
  PaginatedBooksResponse,
} from '@mini-library/shared/catalog';

import { apiFetch } from '@/shared/api';

export type CatalogListFilters = Partial<BookFilterQuery>;

export function buildBooksQueryString(query: CatalogListFilters = {}): string {
  const params = new URLSearchParams();

  const q = query.q?.trim();
  if (q) {
    params.set('q', q);
  }

  const category = query.category?.trim();
  if (category) {
    params.set('category', category);
  }

  if (query.availableOnly === true) {
    params.set('availableOnly', 'true');
  }

  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }

  if (query.limit !== undefined) {
    params.set('limit', String(query.limit));
  }

  return params.toString();
}

export async function listBooks(
  query: CatalogListFilters = {},
): Promise<PaginatedBooksResponse> {
  const qs = buildBooksQueryString(query);
  const url = qs ? `/api/books?${qs}` : '/api/books';
  return apiFetch<PaginatedBooksResponse>(url, { method: 'GET' });
}

export async function listCategories(): Promise<CategoriesResponse> {
  return apiFetch<CategoriesResponse>('/api/books/categories', { method: 'GET' });
}

export async function getBook(id: string): Promise<BookDetailsResponse> {
  return apiFetch<BookDetailsResponse>(`/api/books/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}
