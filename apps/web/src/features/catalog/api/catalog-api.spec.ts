import type {
  BookDetailsResponse,
  CategoriesResponse,
  PaginatedBooksResponse,
} from '@mini-library/shared/catalog';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  buildBooksQueryString,
  getBook,
  listBooks,
  listCategories,
} from './catalog-api';

const sampleBooksResponse: PaginatedBooksResponse = {
  items: [
    {
      id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a',
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      isbn: '978-0134494166',
      category: 'Software Engineering',
      totalCopies: 3,
      availableCopies: 2,
    },
  ],
  meta: {
    page: 1,
    limit: 12,
    totalItems: 1,
    totalPages: 1,
  },
};

const sampleCategoriesResponse: CategoriesResponse = {
  categories: ['History', 'Software Engineering'],
};

const sampleBookDetailsResponse: BookDetailsResponse = {
  book: {
    id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a',
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '978-0134494166',
    category: 'Software Engineering',
    totalCopies: 3,
    availableCopies: 2,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
};

describe('catalog-api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('buildBooksQueryString', () => {
    it('returns an empty string when no filters are provided', () => {
      expect(buildBooksQueryString()).toBe('');
      expect(buildBooksQueryString({})).toBe('');
    });

    it('omits blank strings and false availableOnly', () => {
      expect(
        buildBooksQueryString({
          q: '   ',
          category: '',
          availableOnly: false,
        }),
      ).toBe('');
    });

    it('serializes trimmed q, category, availableOnly=true, page, and limit', () => {
      const qs = buildBooksQueryString({
        q: '  Clean Code  ',
        category: ' Software Engineering ',
        availableOnly: true,
        page: 2,
        limit: 12,
      });

      const params = new URLSearchParams(qs);
      expect(params.get('q')).toBe('Clean Code');
      expect(params.get('category')).toBe('Software Engineering');
      expect(params.get('availableOnly')).toBe('true');
      expect(params.get('page')).toBe('2');
      expect(params.get('limit')).toBe('12');
    });
  });

  describe('API wrappers', () => {
    it('listBooks calls /api/books without query string when filters are empty', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleBooksResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listBooks()).resolves.toEqual(sampleBooksResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/books');
      expect(init.method).toBe('GET');
    });

    it('listBooks appends serialized query parameters', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleBooksResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await listBooks({ q: 'Clean', availableOnly: true, page: 2 });

      const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/books?q=Clean&availableOnly=true&page=2');
    });

    it('listCategories calls /api/books/categories', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleCategoriesResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listCategories()).resolves.toEqual(sampleCategoriesResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/books/categories');
      expect(init.method).toBe('GET');
    });

    it('getBook calls /api/books/:id with encoded book id', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleBookDetailsResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const id = '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a';
      await expect(getBook(id)).resolves.toEqual(sampleBookDetailsResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`/api/books/${id}`);
      expect(init.method).toBe('GET');
    });
  });
});
