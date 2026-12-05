import { Injectable } from '@nestjs/common';
import type { BookFilterQuery, PaginatedBooksResponse } from '@mini-library/shared/catalog';
import { PrismaService } from '../../../../common/prisma/index.js';
import type { Prisma } from '../../../../generated/prisma/client.js';

@Injectable()
export class ListBooksUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: BookFilterQuery): Promise<PaginatedBooksResponse> {
    const where: Prisma.BookWhereInput = {};

    if (query.q !== undefined) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { author: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    if (query.category !== undefined) {
      where.category = query.category;
    }

    if (query.availableOnly === true) {
      where.availableCopies = { gte: 1 };
    }

    const skip = (query.page - 1) * query.limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.book.findMany({
        where,
        select: {
          id: true,
          title: true,
          author: true,
          isbn: true,
          category: true,
          totalCopies: true,
          availableCopies: true,
        },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / query.limit),
      },
    };
  }
}
