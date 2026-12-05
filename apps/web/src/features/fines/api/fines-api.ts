import type {
  LibrarianFinesListResponse,
  LibrarianFinesQuery,
  MemberFinesListResponse,
  MemberFinesQuery,
  PayFineResponse,
} from '@mini-library/shared/fines';

import { apiFetch } from '@/shared/api';

export type MemberFinesListFilters = Partial<MemberFinesQuery>;
export type LibrarianFinesListFilters = Partial<LibrarianFinesQuery>;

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

export function buildLibrarianFinesQueryString(query: LibrarianFinesListFilters = {}): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set('status', query.status);
  }

  const trimmedSearch = query.q?.trim();
  if (trimmedSearch) {
    params.set('q', trimmedSearch);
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

export async function listAllFines(
  query: LibrarianFinesListFilters = {},
): Promise<LibrarianFinesListResponse> {
  const qs = buildLibrarianFinesQueryString(query);
  const url = qs ? `/api/fines?${qs}` : '/api/fines';
  return apiFetch<LibrarianFinesListResponse>(url, { method: 'GET' });
}

export async function payFine(fineId: string): Promise<PayFineResponse> {
  return apiFetch<PayFineResponse>(`/api/fines/${encodeURIComponent(fineId)}/pay`, {
    method: 'POST',
  });
}
