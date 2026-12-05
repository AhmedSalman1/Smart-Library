import type { UserRole } from '@mini-library/shared/auth';

const AUTH_ROUTES = new Set(['/login', '/register']);

export function getRoleHomePath(role: UserRole): string {
  return role === 'LIBRARIAN' ? '/librarian/loans' : '/';
}

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function isSafeInternalPath(path: string | null | undefined): path is string {
  if (!path) {
    return false;
  }

  const trimmed = path.trim();
  if (!trimmed.startsWith('/')) {
    return false;
  }

  // Reject protocol-relative URLs (//evil.com), backslashes, or control characters
  if (trimmed.startsWith('//') || trimmed.includes('\\') || hasControlCharacter(trimmed)) {
    return false;
  }

  return true;
}

function getPathnameWithoutQuery(path: string): string {
  const queryIndex = path.indexOf('?');
  const hashIndex = path.indexOf('#');
  const endIndex =
    queryIndex === -1
      ? hashIndex
      : hashIndex === -1
        ? queryIndex
        : Math.min(queryIndex, hashIndex);
  return endIndex === -1 ? path : path.slice(0, endIndex);
}

export function resolvePostAuthRedirect(role: UserRole, nextPath?: string | null): string {
  const fallback = getRoleHomePath(role);

  if (!isSafeInternalPath(nextPath)) {
    return fallback;
  }

  const normalized = nextPath.trim();
  const pathname = getPathnameWithoutQuery(normalized);

  if (AUTH_ROUTES.has(pathname)) {
    return fallback;
  }

  if (role === 'MEMBER' && (pathname === '/librarian' || pathname.startsWith('/librarian/'))) {
    return fallback;
  }

  if (
    role === 'LIBRARIAN' &&
    (pathname === '/my-loans' ||
      pathname.startsWith('/my-loans/') ||
      pathname === '/my-fines' ||
      pathname.startsWith('/my-fines/'))
  ) {
    return fallback;
  }

  return normalized;
}

export function buildLoginRedirectUrl(pathname: string, search?: string): string {
  const fullPath = search ? `${pathname}${search.startsWith('?') ? search : `?${search}`}` : pathname;

  if (!isSafeInternalPath(fullPath)) {
    return '/login';
  }

  const cleanPathname = getPathnameWithoutQuery(fullPath);
  if (cleanPathname === '/' || AUTH_ROUTES.has(cleanPathname)) {
    return '/login';
  }

  return `/login?next=${encodeURIComponent(fullPath)}`;
}
