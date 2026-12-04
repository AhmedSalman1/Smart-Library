import 'reflect-metadata';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { UserResponseSchema } from '@mini-library/shared/auth';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import dotenv from 'dotenv';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../prisma/seed.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/common/prisma/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run auth integration tests.');
}

function getSetCookieHeaders(res: Response): string[] {
  const headersWithGetSetCookie = res.headers as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof headersWithGetSetCookie.getSetCookie === 'function') {
    return headersWithGetSetCookie.getSetCookie();
  }
  const single = res.headers.get('set-cookie');
  return single ? [single] : [];
}

function findAuthSetCookie(res: Response): string {
  const cookies = getSetCookieHeaders(res);
  const authCookie = cookies.find((header) => header.startsWith(`${AUTH_COOKIE_NAME}=`));
  expect(authCookie).toBeDefined();
  return authCookie!;
}

function extractCookiePair(setCookieHeader: string): string {
  return setCookieHeader.split(';')[0] ?? '';
}

describe('Auth module HTTP integration (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let baseUrl: string;

  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
  };

  async function resetDatabase(): Promise<void> {
    await prisma.fine.deleteMany();
    await prisma.loan.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();
  }

  beforeAll(async () => {
    const prismaCliPath = require.resolve('prisma/build/index.js');
    execFileSync(process.execPath, [prismaCliPath, 'migrate', 'deploy'], {
      cwd: apiRoot,
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl,
      },
      stdio: 'pipe',
    });

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.JWT_SECRET = 'auth-e2e-integration-jwt-secret-key-1234';
    process.env.COOKIE_SECURE = 'false';
    process.env.CORS_ORIGIN = 'http://localhost:3000';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);

    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
    prisma = app.get(PrismaService);
    jwtService = app.get(JwtService);
  }, 30_000);

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    if (prisma) {
      await resetDatabase();
    }
    await app?.close();

    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it('registers a new MEMBER with normalized email, argon2id hash, and HttpOnly JWT cookie, and rejects duplicates with 409', async () => {
    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: '  Sara Ahmed  ',
        email: '  Sara.Ahmed@Example.COM ',
        password: 'Password123!',
      }),
    });

    expect(registerRes.status).toBe(201);
    const body = (await registerRes.json()) as Record<string, unknown>;
    const parsed = UserResponseSchema.parse(body);

    expect(parsed.user.fullName).toBe('Sara Ahmed');
    expect(parsed.user.email).toBe('sara.ahmed@example.com');
    expect(parsed.user.role).toBe('MEMBER');
    expect('passwordHash' in (body.user as Record<string, unknown>)).toBe(false);

    const setCookie = findAuthSetCookie(registerRes);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('Max-Age=604800');
    expect(setCookie).not.toContain('Secure');

    const storedUser = await prisma.user.findUnique({
      where: { email: 'sara.ahmed@example.com' },
    });
    expect(storedUser).not.toBeNull();
    expect(storedUser!.role).toBe('MEMBER');
    expect(storedUser!.passwordHash.startsWith('$argon2id$')).toBe(true);

    // Case-insensitive duplicate email must return 409 EMAIL_ALREADY_EXISTS
    const duplicateRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Another Sara',
        email: 'SARA.AHMED@example.com',
        password: 'Password456!',
      }),
    });

    expect(duplicateRes.status).toBe(409);
    await expect(duplicateRes.json()).resolves.toEqual({
      error: { code: 'EMAIL_ALREADY_EXISTS' },
    });
  });

  it('returns 400 VALIDATION_ERROR on invalid registration payload', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'A',
        email: 'not-an-email',
        password: 'short',
      }),
    });

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          fullName: [{ code: 'VALIDATION_MIN_LENGTH', params: { min: 2 } }],
          email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
          password: [{ code: 'VALIDATION_PASSWORD_MIN', params: { min: 8 } }],
        },
      },
    });
  });

  it('authenticates both MEMBER and seeded LIBRARIAN accounts on /api/auth/login and rejects invalid credentials with 401', async () => {
    const seedResult = await seedDatabase(prisma);
    const librarianPassword = process.env.SEED_LIBRARIAN_PASSWORD ?? 'ChangeMe123!';

    // Register a member first
    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Omar Hassan',
        email: 'omar@example.com',
        password: 'MemberPass123!',
      }),
    });
    expect(registerRes.status).toBe(201);

    // Member login (mixed-case email)
    const memberLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'OMAR@Example.com',
        password: 'MemberPass123!',
      }),
    });
    expect(memberLoginRes.status).toBe(200);
    const memberBody = UserResponseSchema.parse(await memberLoginRes.json());
    expect(memberBody.user.email).toBe('omar@example.com');
    expect(memberBody.user.role).toBe('MEMBER');
    const memberCookie = findAuthSetCookie(memberLoginRes);
    expect(memberCookie).toContain('HttpOnly');
    expect(memberCookie).toContain('SameSite=Lax');
    expect(memberCookie).toContain('Path=/');
    expect(memberCookie).toContain('Max-Age=604800');

    // Seeded Librarian login
    const librarianLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: seedResult.librarianEmail.toUpperCase(),
        password: librarianPassword,
      }),
    });
    expect(librarianLoginRes.status).toBe(200);
    const librarianBody = UserResponseSchema.parse(await librarianLoginRes.json());
    expect(librarianBody.user.email).toBe(seedResult.librarianEmail);
    expect(librarianBody.user.role).toBe('LIBRARIAN');
    findAuthSetCookie(librarianLoginRes);

    // Wrong password
    const wrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'omar@example.com',
        password: 'WrongPassword123!',
      }),
    });
    expect(wrongPassRes.status).toBe(401);
    await expect(wrongPassRes.json()).resolves.toEqual({
      error: { code: 'INVALID_CREDENTIALS' },
    });

    // Unknown email
    const unknownEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody@example.com',
        password: 'MemberPass123!',
      }),
    });
    expect(unknownEmailRes.status).toBe(401);
    await expect(unknownEmailRes.json()).resolves.toEqual({
      error: { code: 'INVALID_CREDENTIALS' },
    });
  });

  it('serves /api/auth/me for valid sessions and rejects missing, malformed, or expired tokens', async () => {
    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Nour Ali',
        email: 'nour@example.com',
        password: 'Password123!',
      }),
    });
    expect(registerRes.status).toBe(201);
    const registered = UserResponseSchema.parse(await registerRes.json());
    const cookiePair = extractCookiePair(findAuthSetCookie(registerRes));

    // Valid session
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: cookiePair },
    });
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as Record<string, unknown>;
    expect(UserResponseSchema.parse(meJson)).toEqual(registered);
    expect('passwordHash' in (meJson.user as Record<string, unknown>)).toBe(false);

    // Missing cookie
    const missingRes = await fetch(`${baseUrl}/api/auth/me`);
    expect(missingRes.status).toBe(401);
    await expect(missingRes.json()).resolves.toEqual({
      error: { code: 'UNAUTHENTICATED' },
    });

    // Malformed cookie
    const malformedRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=not-a-jwt` },
    });
    expect(malformedRes.status).toBe(401);
    await expect(malformedRes.json()).resolves.toEqual({
      error: { code: 'UNAUTHENTICATED' },
    });

    // Expired JWT
    const expiredToken = await jwtService.signAsync(
      { sub: registered.user.id, role: registered.user.role },
      { expiresIn: -10 },
    );
    const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${expiredToken}` },
    });
    expect(expiredRes.status).toBe(401);
    await expect(expiredRes.json()).resolves.toEqual({
      error: { code: 'TOKEN_EXPIRED' },
    });
  });

  it('requires authentication on /api/auth/logout and clears ml_access_token with Max-Age=0 and 204', async () => {
    // Unauthenticated logout rejected
    const unauthLogoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
    });
    expect(unauthLogoutRes.status).toBe(401);
    await expect(unauthLogoutRes.json()).resolves.toEqual({
      error: { code: 'UNAUTHENTICATED' },
    });

    // Register and logout
    const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Youssef Karim',
        email: 'youssef@example.com',
        password: 'Password123!',
      }),
    });
    const cookiePair = extractCookiePair(findAuthSetCookie(registerRes));

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { cookie: cookiePair },
    });
    expect(logoutRes.status).toBe(204);
    expect(await logoutRes.text()).toBe('');

    const clearedCookie = findAuthSetCookie(logoutRes);
    expect(clearedCookie).toContain(`${AUTH_COOKIE_NAME}=;`);
    expect(clearedCookie).toContain('Max-Age=0');
    expect(clearedCookie).toContain('HttpOnly');
    expect(clearedCookie).toContain('SameSite=Lax');
    expect(clearedCookie).toContain('Path=/');
  });
});
