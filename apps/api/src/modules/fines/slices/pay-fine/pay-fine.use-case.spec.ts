import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { PayFineUseCase } from './pay-fine.use-case.js';

describe('PayFineUseCase', () => {
  const fineId = '019501a0-0000-7000-8000-000000000010';
  const librarianId = '019501a0-0000-7000-8000-000000000099';

  function createMockPrisma() {
    return {
      fine: {
        updateMany: vi.fn(),
        findUnique: vi.fn(),
        findUniqueOrThrow: vi.fn(),
      },
    };
  }

  it('atomically transitions UNPAID fine to PAID and returns updated fine', async () => {
    const prisma = createMockPrisma();
    const createdAt = new Date('2026-12-10T10:00:00.000Z');
    const paidAt = new Date('2026-12-12T11:00:00.000Z');
    const borrowedAt = new Date('2026-11-20T09:00:00.000Z');
    const dueAt = new Date('2026-12-04T21:59:59.000Z');
    const returnedAt = new Date('2026-12-06T12:00:00.000Z');

    prisma.fine.updateMany.mockResolvedValue({ count: 1 });
    prisma.fine.findUniqueOrThrow.mockResolvedValue({
      id: fineId,
      loanId: '019501a0-0000-7000-8000-000000000020',
      lateDays: 2,
      amountEgp: 10,
      status: 'PAID',
      paidAt,
      paidByLibrarianId: librarianId,
      createdAt,
      member: {
        id: '019501a0-0000-7000-8000-000000000001',
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
      },
      loan: {
        id: '019501a0-0000-7000-8000-000000000020',
        borrowedAt,
        dueAt,
        returnedAt,
        book: {
          id: '019501a0-0000-7000-8000-000000000030',
          title: 'Clean Code',
          author: 'Robert C. Martin',
        },
      },
    });

    const useCase = new PayFineUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute(fineId, librarianId);

    expect(prisma.fine.updateMany).toHaveBeenCalledWith({
      where: {
        id: fineId,
        status: 'UNPAID',
      },
      data: {
        status: 'PAID',
        paidAt: expect.any(Date),
        paidByLibrarianId: librarianId,
      },
    });
    expect(result.fine).toEqual({
      id: fineId,
      loanId: '019501a0-0000-7000-8000-000000000020',
      lateDays: 2,
      amountEgp: 10,
      status: 'PAID',
      paidAt: paidAt.toISOString(),
      paidByLibrarianId: librarianId,
      createdAt: createdAt.toISOString(),
      book: {
        id: '019501a0-0000-7000-8000-000000000030',
        title: 'Clean Code',
        author: 'Robert C. Martin',
      },
      member: {
        id: '019501a0-0000-7000-8000-000000000001',
        fullName: 'Ada Lovelace',
        email: 'ada@example.com',
      },
      loan: {
        id: '019501a0-0000-7000-8000-000000000020',
        borrowedAt: borrowedAt.toISOString(),
        dueAt: dueAt.toISOString(),
        returnedAt: returnedAt.toISOString(),
      },
    });
  });

  it('throws 404 FINE_NOT_FOUND when no fine matches id', async () => {
    const prisma = createMockPrisma();
    prisma.fine.updateMany.mockResolvedValue({ count: 0 });
    prisma.fine.findUnique.mockResolvedValue(null);

    const useCase = new PayFineUseCase(prisma as unknown as PrismaService);

    try {
      await useCase.execute(fineId, librarianId);
      expect.unreachable('Expected FINE_NOT_FOUND');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('FINE_NOT_FOUND');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });

  it('throws 409 FINE_ALREADY_PAID when fine exists but is already PAID', async () => {
    const prisma = createMockPrisma();
    prisma.fine.updateMany.mockResolvedValue({ count: 0 });
    prisma.fine.findUnique.mockResolvedValue({ id: fineId });

    const useCase = new PayFineUseCase(prisma as unknown as PrismaService);

    try {
      await useCase.execute(fineId, librarianId);
      expect.unreachable('Expected FINE_ALREADY_PAID');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('FINE_ALREADY_PAID');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    }
  });
});
