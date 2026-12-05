import { Module } from '@nestjs/common';
import { FinesController } from './fines.controller.js';
import { FinesFacade } from './fines.facade.js';
import { ListAllFinesUseCase } from './slices/list-all-fines/list-all-fines.use-case.js';
import { ListMyFinesUseCase } from './slices/list-my-fines/list-my-fines.use-case.js';
import { PayFineUseCase } from './slices/pay-fine/pay-fine.use-case.js';

@Module({
  controllers: [FinesController],
  providers: [FinesFacade, ListMyFinesUseCase, ListAllFinesUseCase, PayFineUseCase],
  exports: [FinesFacade],
})
export class FinesModule {}
