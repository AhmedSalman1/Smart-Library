import { type ExecutionContext, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../errors/domain.exception.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { ROLES_KEY } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

const TEST_JWT_SECRET = 'test-jwt-secret-key-with-at-least-32-chars';

function createHttpContext(request: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    getHandler: () => (() => undefined),
    getClass: () => class DummyController {},
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwtService = new JwtService({
    secret: TEST_JWT_SECRET,
    signOptions: { algorithm: 'HS256' },
    verifyOptions: { algorithms: ['HS256'] },
  });

  it('allows routes decorated with @Public() without checking cookies', async () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) => (key === IS_PUBLIC_KEY ? true : undefined)),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, jwtService);

    const allowed = await guard.canActivate(createHttpContext({ cookies: {} }));
    expect(allowed).toBe(true);
  });

  it('throws 401 UNAUTHENTICATED when ml_access_token cookie is missing', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, jwtService);

    await expect(guard.canActivate(createHttpContext({ cookies: {} }))).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      status: HttpStatus.UNAUTHORIZED,
    });
  });

  it('throws 401 UNAUTHENTICATED when token is malformed or signed with wrong secret', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, jwtService);

    await expect(
      guard.canActivate(
        createHttpContext({
          cookies: { [AUTH_COOKIE_NAME]: 'not.a.valid.jwt' },
        }),
      ),
    ).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
      status: HttpStatus.UNAUTHORIZED,
    });
  });

  it('throws 401 TOKEN_EXPIRED when JWT is expired', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, jwtService);

    const expiredToken = await jwtService.signAsync(
      { sub: '019501a0-0000-7000-8000-000000000001', role: 'MEMBER' },
      { expiresIn: -10 },
    );

    await expect(
      guard.canActivate(
        createHttpContext({
          cookies: { [AUTH_COOKIE_NAME]: expiredToken },
        }),
      ),
    ).rejects.toMatchObject({
      code: 'TOKEN_EXPIRED',
      status: HttpStatus.UNAUTHORIZED,
    });
  });

  it('verifies a valid HS256 JWT cookie and attaches request.user', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector, jwtService);

    const token = await jwtService.signAsync(
      { sub: '019501a0-0000-7000-8000-000000000001', role: 'LIBRARIAN' },
      { expiresIn: '7d' },
    );
    const request: Partial<AuthenticatedRequest> = {
      cookies: { [AUTH_COOKIE_NAME]: token },
    };

    const allowed = await guard.canActivate(createHttpContext(request));
    expect(allowed).toBe(true);
    expect(request.user).toEqual({
      id: '019501a0-0000-7000-8000-000000000001',
      role: 'LIBRARIAN',
    });
  });
});

describe('RolesGuard', () => {
  it('allows access when no @Roles metadata is set', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createHttpContext({}))).toBe(true);
  });

  it('throws 401 UNAUTHENTICATED when route requires a role but request.user is absent', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) => (key === ROLES_KEY ? ['LIBRARIAN'] : undefined)),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createHttpContext({}))).toThrowError(DomainException);
    try {
      guard.canActivate(createHttpContext({}));
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).toErrorResponse()).toEqual({
        error: { code: 'UNAUTHENTICATED' },
      });
    }
  });

  it('throws 403 FORBIDDEN_ROLE with requiredRole param when user role does not match', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) => (key === ROLES_KEY ? ['LIBRARIAN'] : undefined)),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    try {
      guard.canActivate(
        createHttpContext({
          user: { id: '019501a0-0000-7000-8000-000000000002', role: 'MEMBER' },
        }),
      );
      expect.fail('Expected RolesGuard to throw FORBIDDEN_ROLE');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      const domainError = error as DomainException;
      expect(domainError.getStatus()).toBe(HttpStatus.FORBIDDEN);
      expect(domainError.toErrorResponse()).toEqual({
        error: {
          code: 'FORBIDDEN_ROLE',
          params: { requiredRole: 'LIBRARIAN' },
        },
      });
    }
  });

  it('allows access when user role matches @Roles metadata', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) => (key === ROLES_KEY ? ['MEMBER'] : undefined)),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    const allowed = guard.canActivate(
      createHttpContext({
        user: { id: '019501a0-0000-7000-8000-000000000002', role: 'MEMBER' },
      }),
    );
    expect(allowed).toBe(true);
  });
});
