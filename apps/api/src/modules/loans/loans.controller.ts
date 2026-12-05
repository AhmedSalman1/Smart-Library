import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  BorrowBookSchema,
  LibrarianLoansQuerySchema,
  LoanIdParamSchema,
  MemberLoansQuerySchema,
  type BorrowBookInput,
  type BorrowBookResponse,
  type LibrarianLoansListResponse,
  type LibrarianLoansQuery,
  type LoanIdParam,
  type MemberLoansListResponse,
  type MemberLoansQuery,
  type ReturnBookResponse,
} from '@mini-library/shared/loans';
import { type AuthenticatedUser, CurrentUser, Roles } from '../../common/auth/index.js';
import { BorrowBookUseCase } from './slices/borrow-book/borrow-book.use-case.js';
import { ListAllLoansUseCase } from './slices/list-all-loans/list-all-loans.use-case.js';
import { ListMyLoansUseCase } from './slices/list-my-loans/list-my-loans.use-case.js';
import { ReturnBookUseCase } from './slices/return-book/return-book.use-case.js';

@Controller('loans')
export class LoansController {
  constructor(
    private readonly borrowBookUseCase: BorrowBookUseCase,
    private readonly returnBookUseCase: ReturnBookUseCase,
    private readonly listMyLoansUseCase: ListMyLoansUseCase,
    private readonly listAllLoansUseCase: ListAllLoansUseCase,
  ) {}

  @Roles('MEMBER')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async borrowBook(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: BorrowBookSchema }) body: BorrowBookInput,
  ): Promise<BorrowBookResponse> {
    return this.borrowBookUseCase.execute(user.id, body);
  }

  @Roles('MEMBER')
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async listMyLoans(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: MemberLoansQuerySchema }) query: MemberLoansQuery,
  ): Promise<MemberLoansListResponse> {
    return this.listMyLoansUseCase.execute(user.id, query);
  }

  @Roles('LIBRARIAN')
  @Get()
  @HttpCode(HttpStatus.OK)
  async listAllLoans(
    @Query({ schema: LibrarianLoansQuerySchema }) query: LibrarianLoansQuery,
  ): Promise<LibrarianLoansListResponse> {
    return this.listAllLoansUseCase.execute(query);
  }

  @Roles('LIBRARIAN')
  @Post(':id/return')
  @HttpCode(HttpStatus.OK)
  async returnBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param({ schema: LoanIdParamSchema }) params: LoanIdParam,
  ): Promise<ReturnBookResponse> {
    return this.returnBookUseCase.execute(params.id, user.id);
  }
}
