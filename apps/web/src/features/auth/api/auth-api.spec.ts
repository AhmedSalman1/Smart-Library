import type { User } from '@mini-library/shared/auth';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/shared/api';

import { getCurrentUser, login, logout, registerMember } from './auth-api';

const sampleUser: User = {
  id: '0195a3d4-9e70-7c21-a31b-1f2e3d4c5b6a',
  fullName: 'Sara Ahmed',
  email: 'sara@example.com',
  role: 'MEMBER',
  createdAt: '2026-12-01T10:00:00.000Z',
};

describe('auth-api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('getCurrentUser returns the authenticated user on 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ user: sampleUser }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(getCurrentUser()).resolves.toEqual(sampleUser);
  });

  it('getCurrentUser returns null on 401 UNAUTHENTICATED or TOKEN_EXPIRED', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED' } }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(getCurrentUser()).resolves.toBeNull();

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'TOKEN_EXPIRED' } }), {
          status: 401,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('getCurrentUser rethrows non-401 ApiError responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'INTERNAL_SERVER_ERROR' } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );

    await expect(getCurrentUser()).rejects.toBeInstanceOf(ApiError);
  });

  it('login posts credentials and returns UserResponse', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: sampleUser }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const response = await login({ email: 'sara@example.com', password: 'Password123!' });
    expect(response).toEqual({ user: sampleUser });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(init.method).toBe('POST');
  });

  it('registerMember posts member payload and returns UserResponse', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: sampleUser }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const response = await registerMember({
      fullName: 'Sara Ahmed',
      email: 'sara@example.com',
      password: 'Password123!',
    });
    expect(response).toEqual({ user: sampleUser });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/register');
    expect(init.method).toBe('POST');
  });

  it('logout posts to /api/auth/logout and resolves void on 204', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(logout()).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/logout');
    expect(init.method).toBe('POST');
  });
});
