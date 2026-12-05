import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module.js';
import { FinesModule } from '../fines/fines.module.js';
import { LoansController } from './loans.controller.js';
import { BorrowBookUseCase } from './slices/borrow-book/borrow-book.use-case.js';
import { ListAllLoansUseCase } from './slices/list-all-loans/list-all-loans.use-case.js';
import { ListMyLoansUseCase } from './slices/list-my-loans/list-my-loans.use-case.js';
import { ReturnBookUseCase } from './slices/return-book/return-book.use-case.js';

@Module({
  imports: [CatalogModule, FinesModule],
  controllers: [LoansController],
  providers: [BorrowBookUseCase, ReturnBookUseCase, ListMyLoansUseCase, ListAllLoansUseCase],
})
export class LoansModule {}
