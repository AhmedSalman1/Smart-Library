import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiFetch } from './api-client';

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends credentials: include and JSON body when json option is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch<{ ok: boolean }>('/api/auth/login', {
      method: 'POST',
      json: { email: 'user@example.com', password: 'Password123!' },
    });

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(init.credentials).toBe('include');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ email: 'user@example.com', password: 'Password123!' }));
    const headers = new Headers(init.headers);
    expect(headers.get('Content-Type')).toBe('application/json');
    expect(headers.get('Accept')).toBe('application/json');
  });

  it('handles 204 No Content responses without parsing JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await apiFetch<void>('/api/auth/logout', { method: 'POST' });

    expect(result).toBeUndefined();
  });

  it('parses structured API error responses into typed ApiError', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: 'LOAN_LIMIT_REACHED',
            params: { max: 3 },
            fieldErrors: {
              bookId: [{ code: 'VALIDATION_UUID_INVALID' }],
            },
          },
        }),
        {
          status: 409,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/loans', { method: 'POST', json: { bookId: 'bad' } })).rejects.toSatisfy(
      (err: unknown) => {
        expect(err).toBeInstanceOf(ApiError);
        const apiError = err as ApiError;
        expect(apiError.status).toBe(409);
        expect(apiError.code).toBe('LOAN_LIMIT_REACHED');
        expect(apiError.params).toEqual({ max: 3 });
        expect(apiError.fieldErrors).toEqual({
          bookId: [{ code: 'VALIDATION_UUID_INVALID' }],
        });
        return true;
      },
    );
  });

  it('falls back to INTERNAL_SERVER_ERROR on non-JSON error responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('<html>Bad Gateway</html>', {
        status: 502,
        headers: { 'content-type': 'text/html' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/books')).rejects.toMatchObject({
      name: 'ApiError',
      status: 502,
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  it('falls back to INTERNAL_SERVER_ERROR on invalid error schema payloads', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'unexpected shape' }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/books')).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  it('falls back to INTERNAL_SERVER_ERROR on network failures', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/api/books')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      code: 'INTERNAL_SERVER_ERROR',
    });
  });
});
