import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  FineIdParamSchema,
  LibrarianFinesQuerySchema,
  MemberFinesQuerySchema,
  type FineIdParam,
  type LibrarianFinesListResponse,
  type LibrarianFinesQuery,
  type MemberFinesListResponse,
  type MemberFinesQuery,
  type PayFineResponse,
} from '@mini-library/shared/fines';
import { type AuthenticatedUser, CurrentUser, Roles } from '../../common/auth/index.js';
import { ListAllFinesUseCase } from './slices/list-all-fines/list-all-fines.use-case.js';
import { ListMyFinesUseCase } from './slices/list-my-fines/list-my-fines.use-case.js';
import { PayFineUseCase } from './slices/pay-fine/pay-fine.use-case.js';

@Controller('fines')
export class FinesController {
  constructor(
    private readonly listMyFinesUseCase: ListMyFinesUseCase,
    private readonly listAllFinesUseCase: ListAllFinesUseCase,
    private readonly payFineUseCase: PayFineUseCase,
  ) {}

  @Roles('MEMBER')
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async listMyFines(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: MemberFinesQuerySchema }) query: MemberFinesQuery,
  ): Promise<MemberFinesListResponse> {
    return this.listMyFinesUseCase.execute(user.id, query);
  }

  @Roles('LIBRARIAN')
  @Get()
  @HttpCode(HttpStatus.OK)
  async listAllFines(
    @Query({ schema: LibrarianFinesQuerySchema }) query: LibrarianFinesQuery,
  ): Promise<LibrarianFinesListResponse> {
    return this.listAllFinesUseCase.execute(query);
  }

  @Roles('LIBRARIAN')
  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  async payFine(
    @CurrentUser() user: AuthenticatedUser,
    @Param({ schema: FineIdParamSchema }) params: FineIdParam,
  ): Promise<PayFineResponse> {
    return this.payFineUseCase.execute(params.id, user.id);
  }
}
