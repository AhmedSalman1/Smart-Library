import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../common/prisma/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { FinesFacade } from './fines.facade.js';

describe('FinesFacade', () => {
  const memberId = '019501a0-0000-7000-8000-000000000001';
  const loanId = '019501a0-0000-7000-8000-000000000002';
  const fineId = '019501a0-0000-7000-8000-000000000003';
  const bookId = '019501a0-0000-7000-8000-000000000004';

  function createMockClient() {
    return {
      fine: {
        findFirst: vi.fn(),
        create: vi.fn(),
      },
    };
  }

  describe('hasUnpaidFines', () => {
    it('returns true when an UNPAID fine exists for the member', async () => {
      const prisma = createMockClient();
      prisma.fine.findFirst.mockResolvedValue({ id: fineId });

      const facade = new FinesFacade(prisma as unknown as PrismaService);
      const result = await facade.hasUnpaidFines(memberId);

      expect(result).toBe(true);
      expect(prisma.fine.findFirst).toHaveBeenCalledWith({
        where: { memberId, status: 'UNPAID' },
        select: { id: true },
      });
    });

    it('returns false when no UNPAID fine exists and uses tx when provided', async () => {
      const prisma = createMockClient();
      const tx = createMockClient();
      tx.fine.findFirst.mockResolvedValue(null);

      const facade = new FinesFacade(prisma as unknown as PrismaService);
      const result = await facade.hasUnpaidFines(
        memberId,
        tx as unknown as Prisma.TransactionClient,
      );

      expect(result).toBe(false);
      expect(tx.fine.findFirst).toHaveBeenCalledWith({
        where: { memberId, status: 'UNPAID' },
        select: { id: true },
      });
      expect(prisma.fine.findFirst).not.toHaveBeenCalled();
    });
  });

  describe('recordFine', () => {
    it('creates an UNPAID fine inside tx with calculated amountEgp and returns MemberFineResponse', async () => {
      const prisma = createMockClient();
      const tx = createMockClient();
      const createdAt = new Date('2026-12-10T10:00:00.000Z');

      tx.fine.create.mockResolvedValue({
        id: fineId,
        loanId,
        lateDays: 4,
        amountEgp: 20,
        status: 'UNPAID',
        paidAt: null,
        paidByLibrarianId: null,
        createdAt,
        loan: {
          book: {
            id: bookId,
            title: 'Clean Code',
            author: 'Robert C. Martin',
          },
        },
      });

      const facade = new FinesFacade(prisma as unknown as PrismaService);
      const result = await facade.recordFine(
        { loanId, memberId, lateDays: 4 },
        tx as unknown as Prisma.TransactionClient,
      );

      expect(tx.fine.create).toHaveBeenCalledWith({
        data: {
          loanId,
          memberId,
          lateDays: 4,
          amountEgp: 20,
          status: 'UNPAID',
        },
        select: expect.objectContaining({
          id: true,
          loanId: true,
          lateDays: true,
          amountEgp: true,
        }),
      });
      expect(prisma.fine.create).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: fineId,
        loanId,
        lateDays: 4,
        amountEgp: 20,
        status: 'UNPAID',
        paidAt: null,
        paidByLibrarianId: null,
        createdAt: createdAt.toISOString(),
        book: {
          id: bookId,
          title: 'Clean Code',
          author: 'Robert C. Martin',
        },
      });
    });

    it('throws RangeError when lateDays is less than 1 or not an integer', async () => {
      const prisma = createMockClient();
      const tx = createMockClient();
      const facade = new FinesFacade(prisma as unknown as PrismaService);

      await expect(
        facade.recordFine(
          { loanId, memberId, lateDays: 0 },
          tx as unknown as Prisma.TransactionClient,
        ),
      ).rejects.toThrow(RangeError);

      await expect(
        facade.recordFine(
          { loanId, memberId, lateDays: -3 },
          tx as unknown as Prisma.TransactionClient,
        ),
      ).rejects.toThrow(RangeError);

      await expect(
        facade.recordFine(
          { loanId, memberId, lateDays: 1.5 },
          tx as unknown as Prisma.TransactionClient,
        ),
      ).rejects.toThrow(RangeError);

      expect(tx.fine.create).not.toHaveBeenCalled();
    });
  });
});
