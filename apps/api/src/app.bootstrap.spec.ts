import 'reflect-metadata';
import { Body, Controller, Get, type INestApplication, Post } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { RegisterMemberSchema, type RegisterMemberInput } from '@mini-library/shared/auth';
import { AUTH_COOKIE_NAME } from '@mini-library/shared/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { configureApp } from './app.setup.js';
import {
  CurrentUser,
  JwtAuthGuard,
  Public,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from './common/auth/index.js';
import { AppConfigModule, AppConfigService } from './common/config/index.js';
import { HttpErrorFilter } from './common/errors/index.js';
import { createStandardSchemaValidationPipe } from './common/validation/index.js';

@Controller('probe')
class ProbeController {
  @Public()
  @Post('validate')
  validate(@Body({ schema: RegisterMemberSchema }) body: RegisterMemberInput) {
    return { received: body };
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return { user };
  }

  @Roles('LIBRARIAN')
  @Get('librarian-only')
  librarianOnly(@CurrentUser() user: AuthenticatedUser) {
    return { ok: true, userId: user.id };
  }
}

describe('NestJS 12 core infrastructure HTTP pipeline', () => {
  let app: INestApplication;
  let baseUrl: string;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        AppConfigModule.forRoot({
          NODE_ENV: 'test',
          PORT: '3001',
          DATABASE_URL: 'postgresql://mini_library:mini_library_dev@localhost:5432/mini_library',
          JWT_SECRET: 'integration-probe-jwt-secret-key-1234',
          CORS_ORIGIN: 'http://localhost:3000',
        }),
        JwtModule.registerAsync({
          global: true,
          inject: [AppConfigService],
          useFactory: (config: AppConfigService) => ({
            secret: config.jwtSecret,
            signOptions: { algorithm: 'HS256', expiresIn: '7d' },
            verifyOptions: { algorithms: ['HS256'] },
          }),
        }),
      ],
      controllers: [ProbeController],
      providers: [
        { provide: APP_FILTER, useClass: HttpErrorFilter },
        { provide: APP_PIPE, useFactory: createStandardSchemaValidationPipe },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);

    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address !== null ? address.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
    jwtService = app.get(JwtService);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('mounts routes under /api and validates Standard Schema payloads into 400 VALIDATION_ERROR', async () => {
    const res = await fetch(`${baseUrl}/api/probe/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fullName: 'A',
        email: 'bad-email',
        password: '123',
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

  it('enforces JWT cookie authentication and role authorization end-to-end', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/probe/me`);
    expect(unauthRes.status).toBe(401);
    await expect(unauthRes.json()).resolves.toEqual({
      error: { code: 'UNAUTHENTICATED' },
    });

    const memberToken = await jwtService.signAsync({
      sub: '019501a0-0000-7000-8000-000000000099',
      role: 'MEMBER',
    });

    const meRes = await fetch(`${baseUrl}/api/probe/me`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${memberToken}` },
    });
    expect(meRes.status).toBe(200);
    await expect(meRes.json()).resolves.toEqual({
      user: {
        id: '019501a0-0000-7000-8000-000000000099',
        role: 'MEMBER',
      },
    });

    const forbiddenRes = await fetch(`${baseUrl}/api/probe/librarian-only`, {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${memberToken}` },
    });
    expect(forbiddenRes.status).toBe(403);
    await expect(forbiddenRes.json()).resolves.toEqual({
      error: {
        code: 'FORBIDDEN_ROLE',
        params: { requiredRole: 'LIBRARIAN' },
      },
    });
  });
});
