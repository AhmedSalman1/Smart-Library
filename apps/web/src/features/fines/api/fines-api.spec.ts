import type { MemberFinesListResponse } from '@mini-library/shared/fines';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildMemberFinesQueryString, listMyFines } from './fines-api';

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
});
