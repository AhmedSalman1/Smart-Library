import { Injectable } from '@nestjs/common';
import type { LibrarianLoansListResponse, LibrarianLoansQuery } from '@mini-library/shared/loans';
import { PrismaService } from '../../../../common/prisma/index.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { LIBRARIAN_LOAN_SELECT, toLibrarianLoanResponse } from '../../domain/loan-mappers.js';

@Injectable()
export class ListAllLoansUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: LibrarianLoansQuery): Promise<LibrarianLoansListResponse> {
    const nowUtc = new Date();
    const conditions: Prisma.LoanWhereInput[] = [];

    if (query.status !== undefined) {
      conditions.push({ status: query.status });
    }

    if (query.overdueOnly === true) {
      conditions.push({
        status: 'ACTIVE',
        dueAt: {
          lt: nowUtc,
        },
      });
    }

    if (query.q !== undefined) {
      conditions.push({
        OR: [
          { member: { fullName: { contains: query.q, mode: 'insensitive' } } },
          { member: { email: { contains: query.q, mode: 'insensitive' } } },
          { book: { title: { contains: query.q, mode: 'insensitive' } } },
          { book: { author: { contains: query.q, mode: 'insensitive' } } },
        ],
      });
    }

    const where: Prisma.LoanWhereInput = conditions.length > 0 ? { AND: conditions } : {};
    const skip = (query.page - 1) * query.limit;

    const [loans, totalItems] = await Promise.all([
      this.prisma.loan.findMany({
        where,
        select: LIBRARIAN_LOAN_SELECT,
        orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.loan.count({ where }),
    ]);

    return {
      items: loans.map((loan) => toLibrarianLoanResponse(loan, nowUtc)),
      meta: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / query.limit),
      },
    };
  }
}
