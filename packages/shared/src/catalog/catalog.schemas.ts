import { z } from 'zod';
import {
  CATALOG_DEFAULT_PAGE_LIMIT,
  IsoDateTimeSchema,
  OptionalBooleanQuerySchema,
  UuidSchema,
  createPaginatedResponseSchema,
  createPaginationQuerySchema,
} from '../common/index.js';

const OptionalSearchQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(200, 'VALIDATION_MAX_LENGTH').optional(),
);

const OptionalCategoryQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(100, 'VALIDATION_MAX_LENGTH').optional(),
);

export const BookFilterQuerySchema = createPaginationQuerySchema(CATALOG_DEFAULT_PAGE_LIMIT).extend(
  {
    q: OptionalSearchQuerySchema,
    category: OptionalCategoryQuerySchema,
    availableOnly: OptionalBooleanQuerySchema,
  },
);
export type BookFilterQuery = z.infer<typeof BookFilterQuerySchema>;

export const BookIdParamSchema = z.object({
  id: UuidSchema,
});
export type BookIdParam = z.infer<typeof BookIdParamSchema>;

export const BookResponseSchema = z.object({
  id: UuidSchema,
  title: z.string(),
  author: z.string(),
  isbn: z.string().nullable(),
  category: z.string(),
  totalCopies: z.number().int().min(0),
  availableCopies: z.number().int().min(0),
});
export type BookResponse = z.infer<typeof BookResponseSchema>;

export const PaginatedBooksResponseSchema = createPaginatedResponseSchema(BookResponseSchema);
export type PaginatedBooksResponse = z.infer<typeof PaginatedBooksResponseSchema>;

export const BookDetailsSchema = BookResponseSchema.extend({
  createdAt: IsoDateTimeSchema,
});
export type BookDetails = z.infer<typeof BookDetailsSchema>;

export const BookDetailsResponseSchema = z.object({
  book: BookDetailsSchema,
});
export type BookDetailsResponse = z.infer<typeof BookDetailsResponseSchema>;

export const CategoriesResponseSchema = z.object({
  categories: z.array(z.string()),
});
export type CategoriesResponse = z.infer<typeof CategoriesResponseSchema>;
