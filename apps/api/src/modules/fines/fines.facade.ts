import { Injectable } from '@nestjs/common';
import type { MemberFineResponse } from '@mini-library/shared/fines';
import { PrismaService } from '../../common/prisma/index.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { calculateFineAmountEgp } from './domain/fine-calculator.js';
import { MEMBER_FINE_SELECT, toMemberFineResponse } from './domain/fine-mappers.js';

export interface RecordFineInput {
  readonly loanId: string;
  readonly memberId: string;
  readonly lateDays: number;
}

@Injectable()
export class FinesFacade {
  constructor(private readonly prisma: PrismaService) {}

  async hasUnpaidFines(memberId: string, tx?: Prisma.TransactionClient): Promise<boolean> {
    const db = tx ?? this.prisma;

    const unpaidFine = await db.fine.findFirst({
      where: {
        memberId,
        status: 'UNPAID',
      },
      select: {
        id: true,
      },
    });

    return unpaidFine !== null;
  }

  async recordFine(
    input: RecordFineInput,
    tx?: Prisma.TransactionClient,
  ): Promise<MemberFineResponse> {
    if (!Number.isInteger(input.lateDays) || input.lateDays < 1) {
      throw new RangeError('lateDays must be an integer greater than or equal to 1');
    }

    const db = tx ?? this.prisma;
    const amountEgp = calculateFineAmountEgp(input.lateDays);

    const fine = await db.fine.create({
      data: {
        loanId: input.loanId,
        memberId: input.memberId,
        lateDays: input.lateDays,
        amountEgp,
        status: 'UNPAID',
      },
      select: MEMBER_FINE_SELECT,
    });

    return toMemberFineResponse(fine);
  }
}
