import { HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DomainException } from '../../common/errors/index.js';
import type { PrismaService } from '../../common/prisma/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { CatalogFacade } from './catalog.facade.js';

describe('CatalogFacade', () => {
  const bookId = '019501a0-0000-7000-8000-000000000101';

  describe('decrementAvailableCopies', () => {
    it('atomically decrements availableCopies using PrismaService when no tx is passed', async () => {
      const updateMany = vi.fn().mockResolvedValue({ count: 1 });
      const findUnique = vi.fn();

      const facade = new CatalogFacade({
        book: { updateMany, findUnique },
      } as unknown as PrismaService);

      await expect(facade.decrementAvailableCopies(bookId)).resolves.toBeUndefined();

      expect(updateMany).toHaveBeenCalledWith({
        where: {
          id: bookId,
          availableCopies: { gte: 1 },
        },
        data: {
          availableCopies: { decrement: 1 },
        },
      });
      expect(findUnique).not.toHaveBeenCalled();
    });

    it('uses the provided Prisma transaction client when tx is passed', async () => {
      const prismaUpdateMany = vi.fn();
      const txUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
      const tx = {
        book: { updateMany: txUpdateMany, findUnique: vi.fn() },
      } as unknown as Prisma.TransactionClient;

      const facade = new CatalogFacade({
        book: { updateMany: prismaUpdateMany, findUnique: vi.fn() },
      } as unknown as PrismaService);

      await facade.decrementAvailableCopies(bookId, tx);

      expect(txUpdateMany).toHaveBeenCalledTimes(1);
      expect(prismaUpdateMany).not.toHaveBeenCalled();
    });

    it('throws 404 BOOK_NOT_FOUND when count is 0 and the book does not exist', async () => {
      const updateMany = vi.fn().mockResolvedValue({ count: 0 });
      const findUnique = vi.fn().mockResolvedValue(null);

      const facade = new CatalogFacade({
        book: { updateMany, findUnique },
      } as unknown as PrismaService);

      try {
        await facade.decrementAvailableCopies(bookId);
        expect.unreachable('Expected BOOK_NOT_FOUND');
      } catch (error) {
        expect(error).toBeInstanceOf(DomainException);
        expect((error as DomainException).code).toBe('BOOK_NOT_FOUND');
        expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
      }

      expect(findUnique).toHaveBeenCalledWith({
        where: { id: bookId },
        select: { id: true },
      });
    });

    it('throws 409 BOOK_OUT_OF_STOCK when count is 0 and the book exists', async () => {
      const updateMany = vi.fn().mockResolvedValue({ count: 0 });
      const findUnique = vi.fn().mockResolvedValue({ id: bookId });

      const facade = new CatalogFacade({
        book: { updateMany, findUnique },
      } as unknown as PrismaService);

      try {
        await facade.decrementAvailableCopies(bookId);
        expect.unreachable('Expected BOOK_OUT_OF_STOCK');
      } catch (error) {
        expect(error).toBeInstanceOf(DomainException);
        expect((error as DomainException).code).toBe('BOOK_OUT_OF_STOCK');
        expect((error as DomainException).getStatus()).toBe(HttpStatus.CONFLICT);
      }
    });
  });

  describe('incrementAvailableCopies', () => {
    it('atomically increments availableCopies using the provided tx client', async () => {
      const prismaUpdateMany = vi.fn();
      const txUpdateMany = vi.fn().mockResolvedValue({ count: 1 });
      const tx = {
        book: { updateMany: txUpdateMany },
      } as unknown as Prisma.TransactionClient;

      const facade = new CatalogFacade({
        book: { updateMany: prismaUpdateMany },
      } as unknown as PrismaService);

      await expect(facade.incrementAvailableCopies(bookId, tx)).resolves.toBeUndefined();

      expect(txUpdateMany).toHaveBeenCalledWith({
        where: { id: bookId },
        data: {
          availableCopies: { increment: 1 },
        },
      });
      expect(prismaUpdateMany).not.toHaveBeenCalled();
    });

    it('throws 404 BOOK_NOT_FOUND when no book matches on increment', async () => {
      const updateMany = vi.fn().mockResolvedValue({ count: 0 });

      const facade = new CatalogFacade({
        book: { updateMany },
      } as unknown as PrismaService);

      try {
        await facade.incrementAvailableCopies(bookId);
        expect.unreachable('Expected BOOK_NOT_FOUND');
      } catch (error) {
        expect(error).toBeInstanceOf(DomainException);
        expect((error as DomainException).code).toBe('BOOK_NOT_FOUND');
        expect((error as DomainException).getStatus()).toBe(HttpStatus.NOT_FOUND);
      }
    });
  });
});
