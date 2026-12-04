import 'reflect-metadata';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Test } from '@nestjs/testing';
import dotenv from 'dotenv';
import { describe, expect, it } from 'vitest';
import { AppConfigModule } from '../config/index.js';
import { PrismaModule } from './prisma.module.js';
import { PrismaService } from './prisma.service.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../../../.env') });
dotenv.config({ path: path.resolve(currentDir, '../../../../../.env') });

describe('PrismaService lifecycle', () => {
  it('connects to PostgreSQL 17 on module init and disconnects cleanly on close', async () => {
    const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('TEST_DATABASE_URL or DATABASE_URL must be set to verify PrismaService.');
    }

    const moduleRef = await Test.createTestingModule({
      imports: [
        AppConfigModule.forRoot({
          NODE_ENV: 'test',
          DATABASE_URL: databaseUrl,
          JWT_SECRET: 'prisma-lifecycle-test-secret-1234',
        }),
        PrismaModule,
      ],
    }).compile();

    await moduleRef.init();
    const prisma = moduleRef.get(PrismaService);

    const rows = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(rows).toEqual([{ ok: 1 }]);

    await expect(moduleRef.close()).resolves.toBeUndefined();
  });
});
