import { Controller, Get, HttpCode, HttpStatus, Param, Query } from '@nestjs/common';
import {
  BookFilterQuerySchema,
  BookIdParamSchema,
  type BookDetailsResponse,
  type BookFilterQuery,
  type BookIdParam,
  type CategoriesResponse,
  type PaginatedBooksResponse,
} from '@mini-library/shared/catalog';
import { Public } from '../../common/auth/index.js';
import { GetBookDetailsUseCase } from './slices/get-book-details/get-book-details.use-case.js';
import { ListBooksUseCase } from './slices/list-books/list-books.use-case.js';
import { ListCategoriesUseCase } from './slices/list-categories/list-categories.use-case.js';

@Controller('books')
export class CatalogController {
  constructor(
    private readonly listBooksUseCase: ListBooksUseCase,
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getBookDetailsUseCase: GetBookDetailsUseCase,
  ) {}

  @Public()
  @Get()
  @HttpCode(HttpStatus.OK)
  async listBooks(
    @Query({ schema: BookFilterQuerySchema }) query: BookFilterQuery,
  ): Promise<PaginatedBooksResponse> {
    return this.listBooksUseCase.execute(query);
  }

  @Public()
  @Get('categories')
  @HttpCode(HttpStatus.OK)
  async listCategories(): Promise<CategoriesResponse> {
    return this.listCategoriesUseCase.execute();
  }

  @Public()
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getBookDetails(
    @Param({ schema: BookIdParamSchema }) params: BookIdParam,
  ): Promise<BookDetailsResponse> {
    return this.getBookDetailsUseCase.execute(params.id);
  }
}
