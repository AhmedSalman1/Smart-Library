import { Injectable } from '@nestjs/common';
import type { MemberFinesListResponse, MemberFinesQuery } from '@mini-library/shared/fines';
import { PrismaService } from '../../../../common/prisma/index.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { MEMBER_FINE_SELECT, toMemberFineResponse } from '../../domain/fine-mappers.js';

@Injectable()
export class ListMyFinesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(memberId: string, query: MemberFinesQuery): Promise<MemberFinesListResponse> {
    const where: Prisma.FineWhereInput = {
      memberId,
    };

    if (query.status !== undefined) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.limit;

    const [fines, totalItems, unpaidAggregate] = await Promise.all([
      this.prisma.fine.findMany({
        where,
        select: MEMBER_FINE_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip,
        take: query.limit,
      }),
      this.prisma.fine.count({ where }),
      this.prisma.fine.aggregate({
        where: {
          memberId,
          status: 'UNPAID',
        },
        _count: {
          id: true,
        },
        _sum: {
          amountEgp: true,
        },
      }),
    ]);

    return {
      items: fines.map(toMemberFineResponse),
      meta: {
        page: query.page,
        limit: query.limit,
        totalItems,
        totalPages: Math.ceil(totalItems / query.limit),
      },
      summary: {
        unpaidCount: unpaidAggregate._count.id,
        totalUnpaidEgp: unpaidAggregate._sum.amountEgp ?? 0,
      },
    };
  }
}
