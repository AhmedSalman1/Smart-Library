import { HttpStatus } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../../../common/errors/index.js';
import type { PrismaService } from '../../../../common/prisma/index.js';
import type { CatalogFacade } from '../../../catalog/catalog.facade.js';
import type { FinesFacade } from '../../../fines/fines.facade.js';
import { ReturnBookUseCase } from './return-book.use-case.js';

const MEMBER_ID = '01950000-0000-7000-8000-000000000001';
const LIBRARIAN_ID = '01950000-0000-7000-8000-000000000002';
const BOOK_ID = '01950000-0000-7000-8000-000000000010';
const LOAN_ID = '01950000-0000-7000-8000-000000000100';
const FINE_ID = '01950000-0000-7000-8000-000000000200';

describe('ReturnBookUseCase', () => {
  const borrowedAt = new Date('2026-12-03T10:00:00.000Z');
  const dueAt = new Date('2026-12-17T21:59:59.999Z'); // 2026-12-17 23:59:59.999 Cairo

  let txMock: {
    $queryRaw: ReturnType<typeof vi.fn>;
    loan: {
      update: ReturnType<typeof vi.fn>;
    };
  };
  let prismaMock: { $transaction: ReturnType<typeof vi.fn> };
  let catalogFacadeMock: { incrementAvailableCopies: ReturnType<typeof vi.fn> };
  let finesFacadeMock: { recordFine: ReturnType<typeof vi.fn> };
  let useCase: ReturnBookUseCase;

  beforeEach(() => {
    vi.useFakeTimers();

    txMock = {
      $queryRaw: vi.fn(),
      loan: {
        update: vi.fn(),
      },
    };
    prismaMock = {
      $transaction: vi.fn((callback: (tx: typeof txMock) => unknown) => callback(txMock)),
    };
    catalogFacadeMock = {
      incrementAvailableCopies: vi.fn().mockResolvedValue(undefined),
    };
    finesFacadeMock = {
      recordFine: vi.fn(),
    };

    useCase = new ReturnBookUseCase(
      prismaMock as unknown as PrismaService,
      catalogFacadeMock as unknown as CatalogFacade,
      finesFacadeMock as unknown as FinesFacade,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns an on-time loan, restores copy inventory, and creates no fine', async () => {
    const returnedAt = new Date('2026-12-17T20:00:00.000Z');
    vi.setSystemTime(returnedAt);

    txMock.$queryRaw.mockResolvedValueOnce([
      {
        id: LOAN_ID,
        status: 'ACTIVE',
        book_id: BOOK_ID,
        member_id: MEMBER_ID,
        due_at: dueAt,
      },
    ]);
    txMock.loan.update.mockResolvedValueOnce({
      id: LOAN_ID,
      status: 'RETURNED',
      borrowedAt,
      dueAt,
      returnedAt,
      returnedByLibrarianId: LIBRARIAN_ID,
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
    });

    const result = await useCase.execute(LOAN_ID, LIBRARIAN_ID);

    expect(catalogFacadeMock.incrementAvailableCopies).toHaveBeenCalledWith(BOOK_ID, txMock);
    expect(finesFacadeMock.recordFine).not.toHaveBeenCalled();
    expect(result.fine).toBeNull();
    expect(result.loan.status).toBe('RETURNED');
    expect(result.loan.returnedAt).toBe(returnedAt.toISOString());
    expect(result.loan.returnedByLibrarianId).toBe(LIBRARIAN_ID);
    expect(result.loan.isOverdue).toBe(false);
    expect(result.loan.fine).toBeNull();
  });

  it('returns an overdue loan, restores inventory, and records a fine via FinesFacade', async () => {
    // 2026-12-20 12:00 Cairo -> 3 calendar days past 2026-12-17
    const returnedAt = new Date('2026-12-20T10:00:00.000Z');
    vi.setSystemTime(returnedAt);

    txMock.$queryRaw.mockResolvedValueOnce([
      {
        id: LOAN_ID,
        status: 'ACTIVE',
        book_id: BOOK_ID,
        member_id: MEMBER_ID,
        due_at: dueAt,
      },
    ]);
    txMock.loan.update.mockResolvedValueOnce({
      id: LOAN_ID,
      status: 'RETURNED',
      borrowedAt,
      dueAt,
      returnedAt,
      returnedByLibrarianId: LIBRARIAN_ID,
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
    });

    const recordedFine = {
      id: FINE_ID,
      loanId: LOAN_ID,
      lateDays: 3,
      amountEgp: 15,
      status: 'UNPAID' as const,
      paidAt: null,
      paidByLibrarianId: null,
      createdAt: returnedAt.toISOString(),
      book: {
        id: BOOK_ID,
        title: 'Clean Code',
        author: 'Robert C. Martin',
      },
    };
    finesFacadeMock.recordFine.mockResolvedValueOnce(recordedFine);

    const result = await useCase.execute(LOAN_ID, LIBRARIAN_ID);

    expect(catalogFacadeMock.incrementAvailableCopies).toHaveBeenCalledWith(BOOK_ID, txMock);
    expect(finesFacadeMock.recordFine).toHaveBeenCalledWith(
      {
        loanId: LOAN_ID,
        memberId: MEMBER_ID,
        lateDays: 3,
      },
      txMock,
    );
    expect(result.fine).toEqual(recordedFine);
    expect(result.loan.fine).toEqual({
      id: FINE_ID,
      lateDays: 3,
      amountEgp: 15,
      status: 'UNPAID',
    });
  });

  it('throws 404 LOAN_NOT_FOUND when loan does not exist', async () => {
    txMock.$queryRaw.mockResolvedValueOnce([]);

    try {
      await useCase.execute(LOAN_ID, LIBRARIAN_ID);
      expect.fail('Expected DomainException');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('LOAN_NOT_FOUND');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });

  it('throws 409 LOAN_ALREADY_RETURNED when loan is already RETURNED', async () => {
    txMock.$queryRaw.mockResolvedValueOnce([
      {
        id: LOAN_ID,
        status: 'RETURNED',
        book_id: BOOK_ID,
        member_id: MEMBER_ID,
        due_at: dueAt,
      },
    ]);

    try {
      await useCase.execute(LOAN_ID, LIBRARIAN_ID);
      expect.fail('Expected DomainException');
    } catch (error) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe('LOAN_ALREADY_RETURNED');
      expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
    }
    expect(txMock.loan.update).not.toHaveBeenCalled();
  });
});
