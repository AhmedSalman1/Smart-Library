import { describe, expect, it } from 'vitest';

import {
  buildLoginRedirectUrl,
  getRoleHomePath,
  isSafeInternalPath,
  resolvePostAuthRedirect,
} from './redirect';

describe('auth redirect utilities', () => {
  it('returns role home paths for MEMBER and LIBRARIAN', () => {
    expect(getRoleHomePath('MEMBER')).toBe('/');
    expect(getRoleHomePath('LIBRARIAN')).toBe('/librarian/loans');
  });

  it('validates safe internal paths and rejects open redirects', () => {
    expect(isSafeInternalPath('/')).toBe(true);
    expect(isSafeInternalPath('/my-loans?status=ACTIVE')).toBe(true);
    expect(isSafeInternalPath('/librarian/fines')).toBe(true);

    expect(isSafeInternalPath(null)).toBe(false);
    expect(isSafeInternalPath('')).toBe(false);
    expect(isSafeInternalPath('https://evil.example.com')).toBe(false);
    expect(isSafeInternalPath('//evil.example.com')).toBe(false);
    expect(isSafeInternalPath('/\\evil.example.com')).toBe(false);
  });

  it('resolves post-auth redirects respecting role and safe internal next paths', () => {
    expect(resolvePostAuthRedirect('MEMBER')).toBe('/');
    expect(resolvePostAuthRedirect('LIBRARIAN')).toBe('/librarian/loans');
    expect(resolvePostAuthRedirect('MEMBER', '/my-loans')).toBe('/my-loans');
    expect(resolvePostAuthRedirect('LIBRARIAN', '/librarian/fines')).toBe('/librarian/fines');

    // Prevents auth redirect loops and unsafe URLs
    expect(resolvePostAuthRedirect('MEMBER', '/login')).toBe('/');
    expect(resolvePostAuthRedirect('LIBRARIAN', '/register')).toBe('/librarian/loans');
    expect(resolvePostAuthRedirect('MEMBER', 'https://evil.example.com')).toBe('/');
    expect(resolvePostAuthRedirect('LIBRARIAN', '//evil.example.com')).toBe('/librarian/loans');

    // Prevents cross-role next redirects
    expect(resolvePostAuthRedirect('MEMBER', '/librarian/loans')).toBe('/');
    expect(resolvePostAuthRedirect('LIBRARIAN', '/my-fines')).toBe('/librarian/loans');
  });

  it('builds login redirect URLs with encoded next param when needed', () => {
    expect(buildLoginRedirectUrl('/')).toBe('/login');
    expect(buildLoginRedirectUrl('/login')).toBe('/login');
    expect(buildLoginRedirectUrl('/register')).toBe('/login');
    expect(buildLoginRedirectUrl('/my-loans')).toBe('/login?next=%2Fmy-loans');
    expect(buildLoginRedirectUrl('/librarian/loans', 'overdueOnly=true')).toBe(
      '/login?next=%2Flibrarian%2Floans%3FoverdueOnly%3Dtrue',
    );
  });
});
