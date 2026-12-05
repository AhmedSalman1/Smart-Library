import 'reflect-metadata';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpStatus, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import dotenv from 'dotenv';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/common/prisma/index.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(currentDir, '..');
const repoRoot = path.resolve(apiRoot, '../..');

dotenv.config({ path: path.resolve(apiRoot, '.env') });
dotenv.config({ path: path.resolve(repoRoot, '.env') });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL must be set to run health E2E tests.');
}

describe('GET /api/health (PostgreSQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;

  const originalEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    JWT_SECRET: process.env.JWT_SECRET,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    CORS_ORIGIN: process.env.CORS_ORIGIN,
  };

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = testDatabaseUrl;
    process.env.JWT_SECRET = 'health-e2e-integration-jwt-secret-key-12';
    process.env.COOKIE_SECURE = 'false';
    process.env.CORS_ORIGIN = 'http://localhost:3000';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);

    const address = app.getHttpServer().address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to determine HTTP server address');
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();

    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  it('returns 200 { status: "ok", db: "up" } without authentication cookie', async () => {
    const response = await fetch(`${baseUrl}/api/health`);

    expect(response.status).toBe(HttpStatus.OK);
    expect(await response.json()).toEqual({ status: 'ok', db: 'up' });
  });

  it('returns 503 { status: "degraded", db: "down" } when database ping fails', async () => {
    const spy = vi
      .spyOn(prisma, '$queryRaw')
      .mockRejectedValueOnce(new Error('Database connection unavailable'));

    try {
      const response = await fetch(`${baseUrl}/api/health`);

      expect(response.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(await response.json()).toEqual({ status: 'degraded', db: 'down' });
    } finally {
      spy.mockRestore();
    }
  });
});
