import { Injectable } from '@nestjs/common';
import { MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import type { MemberLoansListResponse, MemberLoansQuery } from '@mini-library/shared/loans';
import { PrismaService } from '../../../../common/prisma/index.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { MEMBER_LOAN_SELECT, toMemberLoanResponse } from '../../domain/loan-mappers.js';

@Injectable()
export class ListMyLoansUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(memberId: string, query: MemberLoansQuery): Promise<MemberLoansListResponse> {
    const nowUtc = new Date();
    const where: Prisma.LoanWhereInput = {
      memberId,
    };

    if (query.status !== undefined) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [loans, totalItems, activeCount, overdueCount] = await Promise.all([
      this.prisma.loan.findMany({
        where,
        select: MEMBER_LOAN_SELECT,
        orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.loan.count({ where }),
      this.prisma.loan.count({
        where: {
          memberId,
          status: 'ACTIVE',
        },
      }),
      this.prisma.loan.count({
        where: {
          memberId,
          status: 'ACTIVE',
          dueAt: {
            lt: nowUtc,
          },
        },
      }),
    ]);

    return {
      items: loans.map((loan) => toMemberLoanResponse(loan, nowUtc)),
      meta: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / query.limit),
      },
      summary: {
        activeCount,
        maxConcurrentLoans: MAX_CONCURRENT_LOANS,
        overdueCount,
      },
    };
  }
}
