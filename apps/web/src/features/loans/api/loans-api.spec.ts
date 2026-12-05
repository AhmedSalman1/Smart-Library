import type {
  BorrowBookResponse,
  LibrarianLoansListResponse,
  MemberLoansListResponse,
  ReturnBookResponse,
} from '@mini-library/shared/loans';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  borrowBook,
  buildLibrarianLoansQueryString,
  buildMemberLoansQueryString,
  listAllLoans,
  listMyLoans,
  returnBook,
} from './loans-api';

const sampleLoan = {
  id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a',
  status: 'ACTIVE' as const,
  borrowedAt: '2026-12-01T10:00:00.000Z',
  dueAt: '2026-12-15T21:59:59.000Z',
  returnedAt: null,
  returnedByLibrarianId: null,
  isOverdue: false,
  liveLateDays: 0,
  liveAccruedFineEgp: 0,
  book: {
    id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6b',
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    category: 'Software Engineering',
  },
  fine: null,
};

const sampleBorrowResponse: BorrowBookResponse = {
  loan: sampleLoan,
};

const sampleLoansListResponse: MemberLoansListResponse = {
  items: [sampleLoan],
  meta: {
    page: 1,
    limit: 20,
    totalItems: 1,
    totalPages: 1,
  },
  summary: {
    activeCount: 1,
    maxConcurrentLoans: 3,
    overdueCount: 0,
  },
};

describe('loans-api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('buildMemberLoansQueryString', () => {
    it('returns an empty string when no query params are provided', () => {
      expect(buildMemberLoansQueryString()).toBe('');
      expect(buildMemberLoansQueryString({})).toBe('');
    });

    it('serializes status, page, and limit', () => {
      const qs = buildMemberLoansQueryString({
        status: 'ACTIVE',
        page: 2,
        limit: 10,
      });

      const params = new URLSearchParams(qs);
      expect(params.get('status')).toBe('ACTIVE');
      expect(params.get('page')).toBe('2');
      expect(params.get('limit')).toBe('10');
    });

    it('omits undefined fields', () => {
      expect(buildMemberLoansQueryString({ status: 'RETURNED' })).toBe('status=RETURNED');
      expect(buildMemberLoansQueryString({ page: 3 })).toBe('page=3');
    });
  });

  describe('API wrappers', () => {
    it('borrowBook posts bookId to /api/loans', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleBorrowResponse), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const bookId = '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6b';
      await expect(borrowBook({ bookId })).resolves.toEqual(sampleBorrowResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/loans');
      expect(init.method).toBe('POST');
      expect(init.body).toBe(JSON.stringify({ bookId }));
    });

    it('listMyLoans calls /api/loans/me without query string when filters are empty', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleLoansListResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listMyLoans()).resolves.toEqual(sampleLoansListResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/loans/me');
      expect(init.method).toBe('GET');
    });

    it('listMyLoans appends serialized query parameters', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleLoansListResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await listMyLoans({ status: 'ACTIVE', page: 2, limit: 20 });

      const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/loans/me?status=ACTIVE&page=2&limit=20');
    });

    it('listAllLoans calls /api/loans without query string when filters are empty', async () => {
      const sampleLibrarianLoansResponse: LibrarianLoansListResponse = {
        items: [
          {
            ...sampleLoan,
            member: {
              id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6c',
              fullName: 'Sara Hassan',
              email: 'sara@example.com',
            },
          },
        ],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
        },
      };

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleLibrarianLoansResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listAllLoans()).resolves.toEqual(sampleLibrarianLoansResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/loans');
      expect(init.method).toBe('GET');
    });

    it('listAllLoans appends serialized librarian filters', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [],
            meta: { page: 2, limit: 15, totalItems: 0, totalPages: 0 },
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
      );
      vi.stubGlobal('fetch', fetchMock);

      await listAllLoans({
        status: 'ACTIVE',
        overdueOnly: true,
        q: '  sara  ',
        page: 2,
        limit: 15,
      });

      const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/loans?status=ACTIVE&overdueOnly=true&q=sara&page=2&limit=15');
    });

    it('returnBook posts to /api/loans/:id/return', async () => {
      const sampleReturnResponse: ReturnBookResponse = {
        loan: {
          ...sampleLoan,
          status: 'RETURNED',
          returnedAt: '2026-12-16T12:00:00.000Z',
          returnedByLibrarianId: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6d',
          member: {
            id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6c',
            fullName: 'Sara Hassan',
            email: 'sara@example.com',
          },
        },
        fine: null,
      };

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleReturnResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(returnBook(sampleLoan.id)).resolves.toEqual(sampleReturnResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`/api/loans/${sampleLoan.id}/return`);
      expect(init.method).toBe('POST');
    });
  });

  describe('buildLibrarianLoansQueryString', () => {
    it('returns an empty string when no query params are provided', () => {
      expect(buildLibrarianLoansQueryString()).toBe('');
      expect(buildLibrarianLoansQueryString({})).toBe('');
    });

    it('serializes status, overdueOnly, trimmed q, page, and limit', () => {
      const qs = buildLibrarianLoansQueryString({
        status: 'ACTIVE',
        overdueOnly: true,
        q: '  Clean Architecture  ',
        page: 2,
        limit: 10,
      });

      const params = new URLSearchParams(qs);
      expect(params.get('status')).toBe('ACTIVE');
      expect(params.get('overdueOnly')).toBe('true');
      expect(params.get('q')).toBe('Clean Architecture');
      expect(params.get('page')).toBe('2');
      expect(params.get('limit')).toBe('10');
    });

    it('omits false overdueOnly and blank search strings', () => {
      expect(buildLibrarianLoansQueryString({ overdueOnly: false, q: '   ' })).toBe('');
    });
  });
});
