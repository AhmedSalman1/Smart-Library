import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListMyFinesUseCase } from './list-my-fines.use-case.js';

describe('ListMyFinesUseCase', () => {
  const memberId = '019501a0-0000-7000-8000-000000000001';
  const fineId = '019501a0-0000-7000-8000-000000000010';
  const loanId = '019501a0-0000-7000-8000-000000000020';
  const bookId = '019501a0-0000-7000-8000-000000000030';

  function createMockPrisma() {
    return {
      fine: {
        findMany: vi.fn(),
        count: vi.fn(),
        aggregate: vi.fn(),
      },
    };
  }

  it('returns paginated member fines and total unpaid summary across all unpaid fines', async () => {
    const prisma = createMockPrisma();
    const createdAt = new Date('2026-12-10T10:00:00.000Z');
    const paidAt = new Date('2026-12-12T15:30:00.000Z');

    prisma.fine.findMany.mockResolvedValue([
      {
        id: fineId,
        loanId,
        lateDays: 3,
        amountEgp: 15,
        status: 'PAID',
        paidAt,
        paidByLibrarianId: '019501a0-0000-7000-8000-000000000099',
        createdAt,
        loan: {
          book: {
            id: bookId,
            title: 'Clean Code',
            author: 'Robert C. Martin',
          },
        },
      },
    ]);
    prisma.fine.count.mockResolvedValue(1);
    prisma.fine.aggregate.mockResolvedValue({
      _count: { id: 2 },
      _sum: { amountEgp: 35 },
    });

    const useCase = new ListMyFinesUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute(memberId, { status: 'PAID', page: 1, limit: 20 });

    expect(prisma.fine.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { memberId, status: 'PAID' },
        skip: 0,
        take: 20,
      }),
    );
    expect(prisma.fine.aggregate).toHaveBeenCalledWith({
      where: { memberId, status: 'UNPAID' },
      _count: { id: true },
      _sum: { amountEgp: true },
    });
    expect(result).toEqual({
      items: [
        {
          id: fineId,
          loanId,
          lateDays: 3,
          amountEgp: 15,
          status: 'PAID',
          paidAt: paidAt.toISOString(),
          paidByLibrarianId: '019501a0-0000-7000-8000-000000000099',
          createdAt: createdAt.toISOString(),
          book: {
            id: bookId,
            title: 'Clean Code',
            author: 'Robert C. Martin',
          },
        },
      ],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
      },
      summary: {
        unpaidCount: 2,
        totalUnpaidEgp: 35,
      },
    });
  });

  it('defaults totalUnpaidEgp to 0 when member has no unpaid fines', async () => {
    const prisma = createMockPrisma();
    prisma.fine.findMany.mockResolvedValue([]);
    prisma.fine.count.mockResolvedValue(0);
    prisma.fine.aggregate.mockResolvedValue({
      _count: { id: 0 },
      _sum: { amountEgp: null },
    });

    const useCase = new ListMyFinesUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute(memberId, { page: 2, limit: 10 });

    expect(prisma.fine.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { memberId },
        skip: 10,
        take: 10,
      }),
    );
    expect(result).toEqual({
      items: [],
      meta: {
        page: 2,
        limit: 10,
        totalItems: 0,
        totalPages: 0,
      },
      summary: {
        unpaidCount: 0,
        totalUnpaidEgp: 0,
      },
    });
  });
});
