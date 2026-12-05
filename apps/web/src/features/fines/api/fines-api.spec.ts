import type {
  LibrarianFinesListResponse,
  MemberFinesListResponse,
  PayFineResponse,
} from '@mini-library/shared/fines';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  buildLibrarianFinesQueryString,
  buildMemberFinesQueryString,
  listAllFines,
  listMyFines,
  payFine,
} from './fines-api';

const sampleFine = {
  id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b7a',
  loanId: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a',
  lateDays: 3,
  amountEgp: 15,
  status: 'UNPAID' as const,
  paidAt: null,
  paidByLibrarianId: null,
  createdAt: '2026-12-18T10:00:00.000Z',
  book: {
    id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6b',
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
  },
};

const sampleFinesListResponse: MemberFinesListResponse = {
  items: [sampleFine],
  meta: {
    page: 1,
    limit: 20,
    totalItems: 1,
    totalPages: 1,
  },
  summary: {
    unpaidCount: 1,
    totalUnpaidEgp: 15,
  },
};

describe('fines-api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('buildMemberFinesQueryString', () => {
    it('returns an empty string when no query params are provided', () => {
      expect(buildMemberFinesQueryString()).toBe('');
      expect(buildMemberFinesQueryString({})).toBe('');
    });

    it('serializes status, page, and limit', () => {
      const qs = buildMemberFinesQueryString({
        status: 'UNPAID',
        page: 2,
        limit: 10,
      });

      const params = new URLSearchParams(qs);
      expect(params.get('status')).toBe('UNPAID');
      expect(params.get('page')).toBe('2');
      expect(params.get('limit')).toBe('10');
    });

    it('omits undefined fields', () => {
      expect(buildMemberFinesQueryString({ status: 'PAID' })).toBe('status=PAID');
      expect(buildMemberFinesQueryString({ page: 3 })).toBe('page=3');
    });
  });

  describe('listMyFines', () => {
    it('calls /api/fines/me without query string when filters are empty', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleFinesListResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listMyFines()).resolves.toEqual(sampleFinesListResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/fines/me');
      expect(init.method).toBe('GET');
    });

    it('appends serialized query parameters', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleFinesListResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await listMyFines({ status: 'UNPAID', page: 2, limit: 20 });

      const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/fines/me?status=UNPAID&page=2&limit=20');
    });
  });

  describe('buildLibrarianFinesQueryString', () => {
    it('returns an empty string when no query params are provided', () => {
      expect(buildLibrarianFinesQueryString()).toBe('');
      expect(buildLibrarianFinesQueryString({})).toBe('');
    });

    it('serializes status, trimmed q, page, and limit', () => {
      const qs = buildLibrarianFinesQueryString({
        status: 'UNPAID',
        q: '  sara@example.com  ',
        page: 2,
        limit: 15,
      });

      const params = new URLSearchParams(qs);
      expect(params.get('status')).toBe('UNPAID');
      expect(params.get('q')).toBe('sara@example.com');
      expect(params.get('page')).toBe('2');
      expect(params.get('limit')).toBe('15');
    });

    it('omits blank search strings and undefined fields', () => {
      expect(buildLibrarianFinesQueryString({ q: '   ' })).toBe('');
      expect(buildLibrarianFinesQueryString({ status: 'PAID' })).toBe('status=PAID');
    });
  });

  describe('listAllFines and payFine', () => {
    const sampleLibrarianFine = {
      ...sampleFine,
      member: {
        id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6c',
        fullName: 'Sara Hassan',
        email: 'sara@example.com',
      },
    };

    const sampleLibrarianFinesResponse: LibrarianFinesListResponse = {
      items: [sampleLibrarianFine],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
      },
    };

    it('listAllFines calls /api/fines without query string when filters are empty', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleLibrarianFinesResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(listAllFines()).resolves.toEqual(sampleLibrarianFinesResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/fines');
      expect(init.method).toBe('GET');
    });

    it('listAllFines appends serialized query parameters', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleLibrarianFinesResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await listAllFines({ status: 'UNPAID', q: '  sara ', page: 2, limit: 10 });

      const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe('/api/fines?status=UNPAID&q=sara&page=2&limit=10');
    });

    it('payFine posts to /api/fines/:id/pay', async () => {
      const samplePayResponse: PayFineResponse = {
        fine: {
          ...sampleLibrarianFine,
          status: 'PAID',
          paidAt: '2026-12-19T11:30:00.000Z',
          paidByLibrarianId: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6d',
        },
      };

      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(samplePayResponse), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      await expect(payFine(sampleFine.id)).resolves.toEqual(samplePayResponse);

      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`/api/fines/${sampleFine.id}/pay`);
      expect(init.method).toBe('POST');
    });
  });
});
