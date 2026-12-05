import { HttpStatus, Injectable } from '@nestjs/common';
import type { BookDetailsResponse } from '@mini-library/shared/catalog';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';

@Injectable()
export class GetBookDetailsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(bookId: string): Promise<BookDetailsResponse> {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true,
        category: true,
        totalCopies: true,
        availableCopies: true,
        createdAt: true,
      },
    });

    if (!book) {
      throw new DomainException('BOOK_NOT_FOUND', HttpStatus.NOT_FOUND);
    }

    return {
      book: {
        id: book.id,
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        category: book.category,
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        createdAt: book.createdAt.toISOString(),
      },
    };
  }
}
