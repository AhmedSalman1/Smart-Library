import { HttpStatus, Injectable } from '@nestjs/common';
import { MAX_CONCURRENT_LOANS } from '@mini-library/shared/common';
import type { BorrowBookInput, BorrowBookResponse } from '@mini-library/shared/loans';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { Prisma } from '../../../../generated/prisma/client.js';
import { CatalogFacade } from '../../../catalog/catalog.facade.js';
import { FinesFacade } from '../../../fines/fines.facade.js';
import {
  MEMBER_LOAN_SELECT,
  type MemberLoanRecord,
  toMemberLoanResponse,
} from '../../domain/loan-mappers.js';
import { computeLoanDueDate } from '../../domain/loan-rules.js';

function isUniqueConstraintViolation(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === 'P2002';
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

@Injectable()
export class BorrowBookUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogFacade: CatalogFacade,
    private readonly finesFacade: FinesFacade,
  ) {}

  async execute(memberId: string, input: BorrowBookInput): Promise<BorrowBookResponse> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Serialize concurrent borrows by the same member
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${memberId}::uuid FOR UPDATE`;

      const nowUtc = new Date();

      // 2. Reject if the member has any unpaid fines
      const hasUnpaidFines = await this.finesFacade.hasUnpaidFines(memberId, tx);
      if (hasUnpaidFines) {
        throw new DomainException('UNPAID_FINES_BLOCKED', HttpStatus.CONFLICT);
      }

      // 3. Reject if the member has any active overdue loan
      const overdueLoan = await tx.loan.findFirst({
        where: {
          memberId,
          status: 'ACTIVE',
          dueAt: {
            lt: nowUtc,
          },
        },
        select: {
          id: true,
        },
      });
      if (overdueLoan) {
        throw new DomainException('OVERDUE_LOANS_BLOCKED', HttpStatus.CONFLICT);
      }

      // 4. Reject if the member already holds MAX_CONCURRENT_LOANS active loans
      const activeLoanCount = await tx.loan.count({
        where: {
          memberId,
          status: 'ACTIVE',
        },
      });
      if (activeLoanCount >= MAX_CONCURRENT_LOANS) {
        throw new DomainException('LOAN_LIMIT_REACHED', HttpStatus.CONFLICT, {
          max: MAX_CONCURRENT_LOANS,
        });
      }

      // 5. Reject if the member already has an active loan for this book
      const duplicateLoan = await tx.loan.findFirst({
        where: {
          memberId,
          bookId: input.bookId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
        },
      });
      if (duplicateLoan) {
        throw new DomainException('DUPLICATE_ACTIVE_LOAN', HttpStatus.CONFLICT);
      }

      // 6. Atomically decrement availableCopies (throws 404 BOOK_NOT_FOUND or 409 BOOK_OUT_OF_STOCK)
      await this.catalogFacade.decrementAvailableCopies(input.bookId, tx);

      // 7. Insert ACTIVE loan with 14-day Cairo due date
      const dueAt = computeLoanDueDate(nowUtc);
      let createdLoan: MemberLoanRecord;

      try {
        createdLoan = await tx.loan.create({
          data: {
            memberId,
            bookId: input.bookId,
            status: 'ACTIVE',
            borrowedAt: nowUtc,
            dueAt,
          },
          select: MEMBER_LOAN_SELECT,
        });
      } catch (error: unknown) {
        if (isUniqueConstraintViolation(error)) {
          throw new DomainException('DUPLICATE_ACTIVE_LOAN', HttpStatus.CONFLICT);
        }
        throw error;
      }

      return {
        loan: toMemberLoanResponse(createdLoan, nowUtc),
      };
    });
  }
}
