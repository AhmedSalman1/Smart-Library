import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../common/prisma/index.js';
import { ListMyLoansUseCase } from './list-my-loans.use-case.js';

const MEMBER_ID = '01950000-0000-7000-8000-000000000001';
const BOOK_ID = '01950000-0000-7000-8000-000000000010';
const LOAN_ID = '01950000-0000-7000-8000-000000000100';

describe('ListMyLoansUseCase', () => {
  const fixedNow = new Date('2026-12-20T10:00:00.000Z'); // 2026-12-20 12:00 Cairo

  let prismaMock: {
    loan: {
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
  };
  let useCase: ListMyLoansUseCase;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);

    prismaMock = {
      loan: {
        findMany: vi.fn(),
        count: vi.fn(),
      },
    };
    useCase = new ListMyLoansUseCase(prismaMock as unknown as PrismaService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns paginated member loans with dynamic overdue evaluation and summary', async () => {
    const borrowedAt = new Date('2026-12-03T10:00:00.000Z');
    const overdueDueAt = new Date('2026-12-17T21:59:59.999Z'); // 3 days overdue at fixedNow

    prismaMock.loan.findMany.mockResolvedValueOnce([
      {
        id: LOAN_ID,
        status: 'ACTIVE',
        borrowedAt,
        dueAt: overdueDueAt,
        returnedAt: null,
        returnedByLibrarianId: null,
        book: {
          id: BOOK_ID,
          title: 'Clean Code',
          author: 'Robert C. Martin',
          category: 'Software Engineering',
        },
        fine: null,
      },
    ]);
    prismaMock.loan.count
      .mockResolvedValueOnce(1) // totalItems
      .mockResolvedValueOnce(2) // activeCount
      .mockResolvedValueOnce(1); // overdueCount

    const result = await useCase.execute(MEMBER_ID, { status: 'ACTIVE', page: 1, limit: 20 });

    expect(prismaMock.loan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { memberId: MEMBER_ID, status: 'ACTIVE' },
        skip: 0,
        take: 20,
      }),
    );

    expect(result).toEqual({
      items: [
        {
          id: LOAN_ID,
          status: 'ACTIVE',
          borrowedAt: borrowedAt.toISOString(),
          dueAt: overdueDueAt.toISOString(),
          returnedAt: null,
          returnedByLibrarianId: null,
          isOverdue: true,
          liveLateDays: 3,
          liveAccruedFineEgp: 15,
          book: {
            id: BOOK_ID,
            title: 'Clean Code',
            author: 'Robert C. Martin',
            category: 'Software Engineering',
          },
          fine: null,
        },
      ],
      meta: {
        page: 1,
        limit: 20,
        totalItems: 1,
        totalPages: 1,
      },
      summary: {
        activeCount: 2,
        maxConcurrentLoans: 3,
        overdueCount: 1,
      },
    });
  });
});
