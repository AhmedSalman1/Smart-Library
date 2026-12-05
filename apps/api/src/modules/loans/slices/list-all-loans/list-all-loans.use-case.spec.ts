import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListAllLoansUseCase } from './list-all-loans.use-case.js';

const MEMBER_ID = '01950000-0000-7000-8000-000000000001';
const BOOK_ID = '01950000-0000-7000-8000-000000000010';
const LOAN_ID = '01950000-0000-7000-8000-000000000100';

describe('ListAllLoansUseCase', () => {
  const fixedNow = new Date('2026-12-20T10:00:00.000Z');

  let prismaMock: {
    loan: {
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
  };
  let useCase: ListAllLoansUseCase;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);

    prismaMock = {
      loan: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
    };
    useCase = new ListAllLoansUseCase(prismaMock as unknown as PrismaService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('applies status, overdueOnly, and case-insensitive q filters across member and book fields', async () => {
    const borrowedAt = new Date('2026-12-03T10:00:00.000Z');
    const dueAt = new Date('2026-12-17T21:59:59.999Z');

    prismaMock.loan.findMany.mockResolvedValueOnce([
      {
        id: LOAN_ID,
        status: 'ACTIVE',
        borrowedAt,
        dueAt,
        returnedAt: null,
        returnedByLibrarianId: null,
        book: {
          id: BOOK_ID,
          title: 'Clean Code',
          author: 'Robert C. Martin',
          category: 'Software Engineering',
        },
        member: {
          id: MEMBER_ID,
          fullName: 'Ada Lovelace',
          email: 'ada@example.com',
        },
        fine: null,
      },
    ]);
    prismaMock.loan.count.mockResolvedValueOnce(1);

    const result = await useCase.execute({
      status: 'ACTIVE',
      overdueOnly: true,
      q: 'ada',
      page: 1,
      limit: 20,
    });

    expect(prismaMock.loan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            { status: 'ACTIVE' },
            { status: 'ACTIVE', dueAt: { lt: fixedNow } },
            {
              OR: [
                { member: { fullName: { contains: 'ada', mode: 'insensitive' } } },
                { member: { email: { contains: 'ada', mode: 'insensitive' } } },
                { book: { title: { contains: 'ada', mode: 'insensitive' } } },
                { book: { author: { contains: 'ada', mode: 'insensitive' } } },
              ],
            },
          ],
        },
        skip: 0,
        take: 20,
      }),
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.member).toEqual({
      id: MEMBER_ID,
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
    });
    expect(result.items[0]?.isOverdue).toBe(true);
    expect(result.items[0]?.liveLateDays).toBe(3);
    expect(result.items[0]?.liveAccruedFineEgp).toBe(15);
    expect(result.meta).toEqual({
      page: 1,
      limit: 20,
      totalItems: 1,
      totalPages: 1,
    });
  });

  it('uses an empty where clause when no filters are supplied', async () => {
    prismaMock.loan.findMany.mockResolvedValueOnce([]);
    prismaMock.loan.count.mockResolvedValueOnce(0);

    const result = await useCase.execute({ page: 1, limit: 20 });

    expect(prismaMock.loan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      }),
    );
    expect(result.items).toEqual([]);
    expect(result.meta.totalPages).toBe(0);
  });
});
