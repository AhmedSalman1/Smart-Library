import { HttpStatus, Injectable } from '@nestjs/common';
import type { PayFineResponse } from '@mini-library/shared/fines';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { LIBRARIAN_FINE_SELECT, toLibrarianFineResponse } from '../../domain/fine-mappers.js';

@Injectable()
export class PayFineUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(fineId: string, librarianId: string): Promise<PayFineResponse> {
    const paidAt = new Date();

    const updated = await this.prisma.fine.updateMany({
      where: {
        id: fineId,
        status: 'UNPAID',
      },
      data: {
        status: 'PAID',
        paidAt,
        paidByLibrarianId: librarianId,
      },
    });

    if (updated.count === 0) {
      const existingFine = await this.prisma.fine.findUnique({
        where: { id: fineId },
        select: { id: true },
      });

      if (!existingFine) {
        throw new DomainException('FINE_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      throw new DomainException('FINE_ALREADY_PAID', HttpStatus.CONFLICT);
    }

    const fine = await this.prisma.fine.findUniqueOrThrow({
      where: { id: fineId },
      select: LIBRARIAN_FINE_SELECT,
    });

    return {
      fine: toLibrarianFineResponse(fine),
    };
  }
}
