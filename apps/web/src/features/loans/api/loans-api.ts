import type {
  BorrowBookInput,
  BorrowBookResponse,
  MemberLoansListResponse,
  MemberLoansQuery,
} from '@mini-library/shared/loans';

import { apiFetch } from '@/shared/api';

export type MemberLoansListFilters = Partial<MemberLoansQuery>;

export function buildMemberLoansQueryString(query: MemberLoansListFilters = {}): string {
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

export async function borrowBook(input: BorrowBookInput): Promise<BorrowBookResponse> {
  return apiFetch<BorrowBookResponse>('/api/loans', {
    method: 'POST',
    json: input,
  });
}

export async function listMyLoans(
  query: MemberLoansListFilters = {},
): Promise<MemberLoansListResponse> {
  const qs = buildMemberLoansQueryString(query);
  const url = qs ? `/api/loans/me?${qs}` : '/api/loans/me';
  return apiFetch<MemberLoansListResponse>(url, { method: 'GET' });
}
