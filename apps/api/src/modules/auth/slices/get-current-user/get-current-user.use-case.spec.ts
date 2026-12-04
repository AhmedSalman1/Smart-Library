import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { UserRole } from '../../../../generated/prisma/client.js';
import { GetCurrentUserUseCase } from './get-current-user.use-case.js';

describe('GetCurrentUserUseCase', () => {
  it('loads current user by id and returns public user payload', async () => {
    const createdAt = new Date('2026-12-04T12:00:00.000Z');
    const findUnique = vi.fn().mockResolvedValue({
      id: '019501a0-0000-7000-8000-000000000005',
      fullName: 'Omar Member',
      email: 'omar@example.com',
      role: UserRole.MEMBER,
      createdAt,
    });

    const useCase = new GetCurrentUserUseCase({
      user: { findUnique },
    } as unknown as PrismaService);

    const result = await useCase.execute({
      id: '019501a0-0000-7000-8000-000000000005',
      role: 'MEMBER',
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: '019501a0-0000-7000-8000-000000000005' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });
    expect(result).toEqual({
      user: {
        id: '019501a0-0000-7000-8000-000000000005',
        fullName: 'Omar Member',
        email: 'omar@example.com',
        role: 'MEMBER',
        createdAt: '2026-12-04T12:00:00.000Z',
      },
    });
  });

  it('throws 401 UNAUTHENTICATED if the user record no longer exists', async () => {
    const useCase = new GetCurrentUserUseCase({
      user: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService);

    try {
      await useCase.execute({
        id: '019501a0-0000-7000-8000-000000000099',
        role: 'MEMBER',
      });
      expect.unreachable('Expected UNAUTHENTICATED');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('UNAUTHENTICATED');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.UNAUTHORIZED);
    }
  });
});
