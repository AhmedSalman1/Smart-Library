import type { MemberFinesListResponse, MemberFinesQuery } from '@mini-library/shared/fines';

import { apiFetch } from '@/shared/api';

export type MemberFinesListFilters = Partial<MemberFinesQuery>;

export function buildMemberFinesQueryString(query: MemberFinesListFilters = {}): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set('status', query.status);
  }

  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }

  if (query.limit !== undefined) {
    params.set('limit', String(query.limit));
  }

  return params.toString();
}

export async function listMyFines(
  query: MemberFinesListFilters = {},
): Promise<MemberFinesListResponse> {
  const qs = buildMemberFinesQueryString(query);
  const url = qs ? `/api/fines/me?${qs}` : '/api/fines/me';
  return apiFetch<MemberFinesListResponse>(url, { method: 'GET' });
}
