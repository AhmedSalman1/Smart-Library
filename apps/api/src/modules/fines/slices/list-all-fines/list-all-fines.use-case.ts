import { Injectable } from '@nestjs/common';
import type { LibrarianFinesListResponse, LibrarianFinesQuery } from '@mini-library/shared/fines';
import { PrismaService } from '../../../../common/prisma/index.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { LIBRARIAN_FINE_SELECT, toLibrarianFineResponse } from '../../domain/fine-mappers.js';

@Injectable()
export class ListAllFinesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: LibrarianFinesQuery): Promise<LibrarianFinesListResponse> {
    const where: Prisma.FineWhereInput = {};

    if (query.status !== undefined) {
      where.status = query.status;
    }

    if (query.q !== undefined) {
      where.OR = [
        { member: { fullName: { contains: query.q, mode: 'insensitive' } } },
        { member: { email: { contains: query.q, mode: 'insensitive' } } },
        { loan: { book: { title: { contains: query.q, mode: 'insensitive' } } } },
        { loan: { book: { author: { contains: query.q, mode: 'insensitive' } } } },
      ];
    }

    const skip = (query.page - 1) * query.limit;

    const [fines, totalItems] = await Promise.all([
      this.prisma.fine.findMany({
        where,
        select: LIBRARIAN_FINE_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.fine.count({ where }),
    ]);

    return {
      items: fines.map(toLibrarianFineResponse),
      meta: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / query.limit),
      },
    };
  }
}
