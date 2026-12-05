import { Injectable } from '@nestjs/common';
import type { CategoriesResponse } from '@mini-library/shared/catalog';
import { PrismaService } from '../../../../common/prisma/index.js';

@Injectable()
export class ListCategoriesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(): Promise<CategoriesResponse> {
    const rows = await this.prisma.book.findMany({
      where: {
        category: {
          not: '',
        },
      },
      distinct: ['category'],
      select: {
        category: true,
      },
      orderBy: {
        category: 'asc',
      },
    });

    return {
      categories: rows
        .map((row) => row.category)
        .filter((category) => category.trim().length > 0),
    };
  }
}
