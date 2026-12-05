import { HttpStatus, Injectable } from '@nestjs/common';
import type { MemberFineResponse } from '@mini-library/shared/fines';
import type { LoanStatus, ReturnBookResponse } from '@mini-library/shared/loans';
import { DomainException } from '../../../../common/errors/index.js';
import { PrismaService } from '../../../../common/prisma/index.js';
import { calculateLateDays } from '../../../../common/time/cairo-time.js';
import { CatalogFacade } from '../../../catalog/catalog.facade.js';
import { FinesFacade } from '../../../fines/fines.facade.js';
import { LIBRARIAN_LOAN_SELECT, toLibrarianLoanResponse } from '../../domain/loan-mappers.js';

interface LockedLoanRow {
  readonly id: string;
  readonly status: LoanStatus;
  readonly book_id: string;
  readonly member_id: string;
  readonly due_at: Date;
}

@Injectable()
export class ReturnBookUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogFacade: CatalogFacade,
    private readonly finesFacade: FinesFacade,
  ) {}

  async execute(loanId: string, librarianId: string): Promise<ReturnBookResponse> {
    return this.prisma.$transaction(async (tx) => {
      // 1. Lock Loan row to prevent double-return races
      const lockedLoans = await tx.$queryRaw<LockedLoanRow[]>`
        SELECT id, status, book_id, member_id, due_at
        FROM loans
        WHERE id = ${loanId}::uuid
        FOR UPDATE
      `;

      const lockedLoan = lockedLoans[0];
      if (!lockedLoan) {
        throw new DomainException('LOAN_NOT_FOUND', HttpStatus.NOT_FOUND);
      }

      if (lockedLoan.status !== 'ACTIVE') {
        throw new DomainException('LOAN_ALREADY_RETURNED', HttpStatus.CONFLICT);
      }

      const nowUtc = new Date();

      // 2. Close the loan with return audit fields
      const updatedLoan = await tx.loan.update({
        where: { id: loanId },
        data: {
          status: 'RETURNED',
          returnedAt: nowUtc,
          returnedByLibrarianId: librarianId,
        },
        select: LIBRARIAN_LOAN_SELECT,
      });

      // 3. Restore available copy inventory
      await this.catalogFacade.incrementAvailableCopies(lockedLoan.book_id, tx);

      // 4. Finalize overdue fine if returned past dueAt
      const lateDays = calculateLateDays(new Date(lockedLoan.due_at), nowUtc);
      let fine: MemberFineResponse | null = null;

      if (lateDays >= 1) {
        fine = await this.finesFacade.recordFine(
          {
            loanId,
            memberId: lockedLoan.member_id,
            lateDays,
          },
          tx,
        );
      }

      const loanResponse = toLibrarianLoanResponse(
        {
          ...updatedLoan,
          fine: fine
            ? {
                id: fine.id,
                lateDays: fine.lateDays,
                amountEgp: fine.amountEgp,
                status: fine.status,
              }
            : null,
        },
        nowUtc,
      );

      return {
        loan: loanResponse,
        fine,
      };
    });
  }
}
