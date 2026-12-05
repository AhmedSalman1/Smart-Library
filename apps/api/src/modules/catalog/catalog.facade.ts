import { HttpStatus, Injectable } from '@nestjs/common';
import { DomainException } from '../../common/errors/index.js';
import { PrismaService } from '../../common/prisma/index.js';
import type { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class CatalogFacade {
  constructor(private readonly prisma: PrismaService) {}

  async decrementAvailableCopies(bookId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const db = tx ?? this.prisma;

    const updated = await db.book.updateMany({
      where: {
        id: bookId,
        availableCopies: {
          gte: 1,
        },
      },
      data: {
        availableCopies: {
          decrement: 1,
        },
      },
    });

    if (updated.count > 0) {
      return;
    }

    const existingBook = await db.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });

    if (!existingBook) {
      throw new DomainException('BOOK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    throw new DomainException('BOOK_OUT_OF_STOCK', HttpStatus.CONFLICT);
  }

  async incrementAvailableCopies(bookId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const db = tx ?? this.prisma;

    const updated = await db.book.updateMany({
      where: {
        id: bookId,
      },
      data: {
        availableCopies: {
          increment: 1,
        },
      },
    });

    if (updated.count === 0) {
      throw new DomainException('BOOK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }
  }
}
