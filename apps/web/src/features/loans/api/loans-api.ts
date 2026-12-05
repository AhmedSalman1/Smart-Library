import type {
  BorrowBookInput,
  BorrowBookResponse,
  LibrarianLoansListResponse,
  LibrarianLoansQuery,
  MemberLoansListResponse,
  MemberLoansQuery,
  ReturnBookResponse,
} from '@mini-library/shared/loans';

import { apiFetch } from '@/shared/api';

export type MemberLoansListFilters = Partial<MemberLoansQuery>;
export type LibrarianLoansListFilters = Partial<LibrarianLoansQuery>;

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

export function buildLibrarianLoansQueryString(query: LibrarianLoansListFilters = {}): string {
  const params = new URLSearchParams();

  if (query.status) {
    params.set('status', query.status);
  }

  if (query.overdueOnly) {
    params.set('overdueOnly', 'true');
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

export async function listAllLoans(
  query: LibrarianLoansListFilters = {},
): Promise<LibrarianLoansListResponse> {
  const qs = buildLibrarianLoansQueryString(query);
  const url = qs ? `/api/loans?${qs}` : '/api/loans';
  return apiFetch<LibrarianLoansListResponse>(url, { method: 'GET' });
}

export async function returnBook(loanId: string): Promise<ReturnBookResponse> {
  return apiFetch<ReturnBookResponse>(`/api/loans/${encodeURIComponent(loanId)}/return`, {
    method: 'POST',
  });
}
