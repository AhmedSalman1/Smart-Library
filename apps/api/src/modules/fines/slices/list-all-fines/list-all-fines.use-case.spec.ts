import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListAllFinesUseCase } from './list-all-fines.use-case.js';

describe('ListAllFinesUseCase', () => {
  function createMockPrisma() {
    return {
      fine: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
    };
  }

  it('applies status and case-insensitive q filters across member and book fields', async () => {
    const prisma = createMockPrisma();
    const createdAt = new Date('2026-12-10T10:00:00.000Z');
    const borrowedAt = new Date('2026-11-20T09:00:00.000Z');
    const dueAt = new Date('2026-12-04T21:59:59.000Z');
    const returnedAt = new Date('2026-12-07T12:00:00.000Z');

    prisma.fine.findMany.mockResolvedValue([
      {
        id: '019501a0-0000-7000-8000-000000000010',
        loanId: '019501a0-0000-7000-8000-000000000020',
        lateDays: 3,
        amountEgp: 15,
        status: 'UNPAID',
        paidAt: null,
        paidByLibrarianId: null,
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
      },
    ]);
    prisma.fine.count.mockResolvedValue(1);

    const useCase = new ListAllFinesUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute({
      status: 'UNPAID',
      q: 'ada',
      page: 1,
      limit: 20,
    });

    expect(prisma.fine.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'UNPAID',
          OR: [
            { member: { fullName: { contains: 'ada', mode: 'insensitive' } } },
            { member: { email: { contains: 'ada', mode: 'insensitive' } } },
            { loan: { book: { title: { contains: 'ada', mode: 'insensitive' } } } },
            { loan: { book: { author: { contains: 'ada', mode: 'insensitive' } } } },
          ],
        },
        skip: 0,
        take: 20,
      }),
    );

    expect(result).toEqual({
      items: [
        {
          id: '019501a0-0000-7000-8000-000000000010',
          loanId: '019501a0-0000-7000-8000-000000000020',
          lateDays: 3,
          amountEgp: 15,
          status: 'UNPAID',
          paidAt: null,
          paidByLibrarianId: null,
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
        },
      ],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
      },
    });
  });

  it('omits optional filters when not provided', async () => {
    const prisma = createMockPrisma();
    prisma.fine.findMany.mockResolvedValue([]);
    prisma.fine.count.mockResolvedValue(0);

    const useCase = new ListAllFinesUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute({ page: 2, limit: 5 });

    expect(prisma.fine.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        skip: 5,
        take: 5,
      }),
    );
    expect(result).toEqual({
      items: [],
      meta: {
        page: 2,
        limit: 5,
        totalItems: 0,
        totalPages: 0,
      },
    });
  });
});
