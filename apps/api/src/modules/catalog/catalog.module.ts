import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller.js';
import { CatalogFacade } from './catalog.facade.js';
import { GetBookDetailsUseCase } from './slices/get-book-details/get-book-details.use-case.js';
import { ListBooksUseCase } from './slices/list-books/list-books.use-case.js';
import { ListCategoriesUseCase } from './slices/list-categories/list-categories.use-case.js';

@Module({
  controllers: [CatalogController],
  providers: [
    CatalogFacade,
    ListBooksUseCase,
    ListCategoriesUseCase,
    GetBookDetailsUseCase,
  ],
  exports: [CatalogFacade],
})
export class CatalogModule {}
