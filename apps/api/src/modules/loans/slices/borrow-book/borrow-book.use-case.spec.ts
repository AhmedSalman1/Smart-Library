import { HttpStatus } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import type { CatalogFacade } from '../../../catalog/catalog.facade.js';
import type { FinesFacade } from '../../../fines/fines.facade.js';
import { BorrowBookUseCase } from './borrow-book.use-case.js';

const MEMBER_ID = '01950000-0000-7000-8000-000000000001';
const BOOK_ID = '01950000-0000-7000-8000-000000000010';
const LOAN_ID = '01950000-0000-7000-8000-000000000100';

describe('BorrowBookUseCase', () => {
  const fixedNow = new Date('2026-12-03T10:00:00.000Z');
  const expectedDueAt = new Date('2026-12-17T21:59:59.999Z');

  let txMock: {
    $queryRaw: ReturnType<typeof vi.fn>;
    loan: {
      findFirst: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let prismaMock: { $transaction: ReturnType<typeof vi.fn> };
  let catalogFacadeMock: { decrementAvailableCopies: ReturnType<typeof vi.fn> };
  let finesFacadeMock: { hasUnpaidFines: ReturnType<typeof vi.fn> };
  let useCase: BorrowBookUseCase;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(fixedNow);

    txMock = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: MEMBER_ID }]),
      loan: {
        findFirst: vi.fn().mockResolvedValue(null),
        count: vi.fn().mockResolvedValue(0),
        create: vi.fn().mockResolvedValue({
          id: LOAN_ID,
          status: 'ACTIVE',
          borrowedAt: fixedNow,
          dueAt: expectedDueAt,
          returnedAt: null,
          returnedByLibrarianId: null,
          book: {
            id: BOOK_ID,
            title: 'Clean Code',
            author: 'Robert C. Martin',
            category: 'Software Engineering',
          },
          fine: null,
        }),
      },
    };

    prismaMock = {
      $transaction: vi.fn((callback: (tx: typeof txMock) => unknown) => callback(txMock)),
    };
    catalogFacadeMock = {
      decrementAvailableCopies: vi.fn().mockResolvedValue(undefined),
    };
    finesFacadeMock = {
      hasUnpaidFines: vi.fn().mockResolvedValue(false),
    };

    useCase = new BorrowBookUseCase(
      prismaMock as unknown as PrismaService,
      catalogFacadeMock as unknown as CatalogFacade,
      finesFacadeMock as unknown as FinesFacade,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('locks member row, validates eligibility, decrements stock, and creates ACTIVE loan', async () => {
    const result = await useCase.execute(MEMBER_ID, { bookId: BOOK_ID });

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(txMock.$queryRaw).toHaveBeenCalledTimes(1);
    expect(finesFacadeMock.hasUnpaidFines).toHaveBeenCalledWith(MEMBER_ID, txMock);
    expect(catalogFacadeMock.decrementAvailableCopies).toHaveBeenCalledWith(BOOK_ID, txMock);
    expect(txMock.loan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          memberId: MEMBER_ID,
          bookId: BOOK_ID,
          status: 'ACTIVE',
          borrowedAt: fixedNow,
          dueAt: expectedDueAt,
        },
      }),
    );

    expect(result).toEqual({
      loan: {
        id: LOAN_ID,
        status: 'ACTIVE',
        borrowedAt: fixedNow.toISOString(),
        dueAt: expectedDueAt.toISOString(),
        returnedAt: null,
        returnedByLibrarianId: null,
        isOverdue: false,
        liveLateDays: 0,
        liveAccruedFineEgp: 0,
        book: {
          id: BOOK_ID,
          title: 'Clean Code',
          author: 'Robert C. Martin',
          category: 'Software Engineering',
        },
        fine: null,
      },
    });
  });

  it('throws 409 UNPAID_FINES_BLOCKED when member has unpaid fines', async () => {
    finesFacadeMock.hasUnpaidFines.mockResolvedValue(true);

    await expect(useCase.execute(MEMBER_ID, { bookId: BOOK_ID })).rejects.toMatchObject({
      code: 'UNPAID_FINES_BLOCKED',
    });
    expect(catalogFacadeMock.decrementAvailableCopies).not.toHaveBeenCalled();
  });

  it('throws 409 OVERDUE_LOANS_BLOCKED when member has an active overdue loan', async () => {
    txMock.loan.findFirst.mockResolvedValueOnce({ id: 'overdue-loan-id' });

    await expect(useCase.execute(MEMBER_ID, { bookId: BOOK_ID })).rejects.toMatchObject({
      code: 'OVERDUE_LOANS_BLOCKED',
    });
    expect(catalogFacadeMock.decrementAvailableCopies).not.toHaveBeenCalled();
  });

  it('throws 409 LOAN_LIMIT_REACHED with { max: 3 } when member has 3 active loans', async () => {
    txMock.loan.count.mockResolvedValueOnce(3);

    try {
      await useCase.execute(MEMBER_ID, { bookId: BOOK_ID });
      expect.fail('Expected DomainException');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('LOAN_LIMIT_REACHED');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
      expect((error as DomainException).params).toEqual({ max: 3 });
    }
    expect(catalogFacadeMock.decrementAvailableCopies).not.toHaveBeenCalled();
  });

  it('throws 409 DUPLICATE_ACTIVE_LOAN when member already holds an active loan for the book', async () => {
    txMock.loan.findFirst
      .mockResolvedValueOnce(null) // overdue check
      .mockResolvedValueOnce({ id: 'dup-loan-id' }); // duplicate check

    await expect(useCase.execute(MEMBER_ID, { bookId: BOOK_ID })).rejects.toMatchObject({
      code: 'DUPLICATE_ACTIVE_LOAN',
    });
    expect(catalogFacadeMock.decrementAvailableCopies).not.toHaveBeenCalled();
  });

  it('maps Prisma P2002 unique constraint violation on loan.create to 409 DUPLICATE_ACTIVE_LOAN', async () => {
    txMock.loan.create.mockRejectedValueOnce({ code: 'P2002' });

    await expect(useCase.execute(MEMBER_ID, { bookId: BOOK_ID })).rejects.toMatchObject({
      code: 'DUPLICATE_ACTIVE_LOAN',
    });
  });

  it('propagates 404 BOOK_NOT_FOUND / 409 BOOK_OUT_OF_STOCK from CatalogFacade', async () => {
    catalogFacadeMock.decrementAvailableCopies.mockRejectedValueOnce(
      new DomainException('BOOK_OUT_OF_STOCK', HttpStatus.CONFLICT),
    );

    await expect(useCase.execute(MEMBER_ID, { bookId: BOOK_ID })).rejects.toMatchObject({
      code: 'BOOK_OUT_OF_STOCK',
    });
    expect(txMock.loan.create).not.toHaveBeenCalled();
  });
});
