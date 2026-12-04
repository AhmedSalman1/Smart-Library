import { z } from 'zod';
import { LIST_DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './constants.js';

export const UuidSchema = z.uuid('VALIDATION_UUID_INVALID');
export type Uuid = z.infer<typeof UuidSchema>;

export const IsoDateTimeSchema = z.iso.datetime();
export type IsoDateTime = z.infer<typeof IsoDateTimeSchema>;

export const OptionalBooleanQuerySchema = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  if (value === 'true' || value === '1') {
    return true;
  }
  if (value === 'false' || value === '0') {
    return false;
  }
  return value;
}, z.boolean().optional());

export function createPaginationQuerySchema(defaultLimit: number = LIST_DEFAULT_PAGE_LIMIT) {
  return z.object({
    page: z.coerce
      .number({ error: 'VALIDATION_REQUIRED' })
      .int({ error: 'VALIDATION_REQUIRED' })
      .min(1, 'VALIDATION_MIN_LENGTH')
      .default(1),
    limit: z.coerce
      .number({ error: 'VALIDATION_REQUIRED' })
      .int({ error: 'VALIDATION_REQUIRED' })
      .min(1, 'VALIDATION_MIN_LENGTH')
      .max(MAX_PAGE_LIMIT, 'VALIDATION_MAX_LENGTH')
      .default(defaultLimit),
  });
}

export const PaginationQuerySchema = createPaginationQuerySchema();
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;

export const PaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(MAX_PAGE_LIMIT),
  totalItems: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export function createPaginatedResponseSchema<T extends z.ZodType>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    meta: PaginationMetaSchema,
  });
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}
