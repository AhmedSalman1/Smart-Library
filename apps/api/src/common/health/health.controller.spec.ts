import { HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/index.js';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('returns 200 ok when PostgreSQL responds to SELECT 1', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    } as unknown as PrismaService;
    const status = vi.fn();
    const res = { status } as unknown as Response;

    const controller = new HealthController(prisma);
    const result = await controller.check(res);

    expect(status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(result).toEqual({ status: 'ok', db: 'up' });
  });

  it('returns 503 degraded when PostgreSQL is unreachable', async () => {
    const prisma = {
      $queryRaw: vi.fn().mockRejectedValue(new Error('Connection terminated unexpectedly')),
    } as unknown as PrismaService;
    const status = vi.fn();
    const res = { status } as unknown as Response;

    const controller = new HealthController(prisma);
    const result = await controller.check(res);

    expect(status).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(result).toEqual({ status: 'degraded', db: 'down' });
  });
});
