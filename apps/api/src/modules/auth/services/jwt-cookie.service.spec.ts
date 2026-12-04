import { JwtService } from '@nestjs/jwt';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AppConfigService } from '../../../common/config/app-config.service.js';
import { parseEnv } from '../../../common/config/env.schema.js';
import { AUTH_COOKIE_MAX_AGE_MS, JwtCookieService } from './jwt-cookie.service.js';

function createConfig(overrides: Record<string, string | undefined> = {}): AppConfigService {
  return new AppConfigService(
    parseEnv({
      NODE_ENV: 'test',
      PORT: '3001',
      DATABASE_URL: 'postgresql://mini_library:mini_library_dev@localhost:5432/mini_library',
      JWT_SECRET: 'unit-test-jwt-secret-key-minimum-32-chars',
      CORS_ORIGIN: 'http://localhost:3000',
      ...overrides,
    }),
  );
}

describe('JwtCookieService', () => {
  it('signs and verifies HS256 JWTs with sub, role, and 7d expiration', async () => {
    const config = createConfig();
    const jwtService = new JwtService({
      secret: config.jwtSecret,
      signOptions: { algorithm: 'HS256', expiresIn: '7d' },
      verifyOptions: { algorithms: ['HS256'] },
    });
    const service = new JwtCookieService(jwtService, config);

    const token = await service.signAccessToken({
      sub: '019501a0-0000-7000-8000-000000000010',
      role: 'MEMBER',
    });

    const payload = await service.verifyAccessToken(token);
    expect(payload.sub).toBe('019501a0-0000-7000-8000-000000000010');
    expect(payload.role).toBe('MEMBER');
    expect(typeof payload.iat).toBe('number');
    expect(typeof payload.exp).toBe('number');
    expect(payload.exp! - payload.iat!).toBe(7 * 24 * 60 * 60);
  });

  it('attaches and clears ml_access_token cookie with contract-compliant flags', () => {
    const config = createConfig({ COOKIE_SECURE: 'true' });
    const jwtService = new JwtService({ secret: config.jwtSecret });
    const service = new JwtCookieService(jwtService, config);

    const cookieSpy = vi.fn();
    const res = { cookie: cookieSpy } as unknown as Response;

    service.attachAuthCookie(res, 'signed-jwt-token');
    expect(cookieSpy).toHaveBeenCalledWith(AUTH_COOKIE_NAME, 'signed-jwt-token', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
      maxAge: AUTH_COOKIE_MAX_AGE_MS,
    });

    cookieSpy.mockClear();
    service.clearAuthCookie(res);
    expect(cookieSpy).toHaveBeenCalledWith(AUTH_COOKIE_NAME, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: true,
      maxAge: 0,
      expires: new Date(0),
    });
  });
});
