import { z } from 'zod';
import {
  IsoDateTimeSchema,
  LIST_DEFAULT_PAGE_LIMIT,
  UuidSchema,
  createPaginatedResponseSchema,
  createPaginationQuerySchema,
} from '../common/index.js';
import { FineStatusSchema } from './fines.constants.js';

const OptionalSearchQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(200, 'VALIDATION_MAX_LENGTH').optional(),
);

export const FineIdParamSchema = z.object({
  id: UuidSchema,
});
export type FineIdParam = z.infer<typeof FineIdParamSchema>;

export const MemberFinesQuerySchema = createPaginationQuerySchema(LIST_DEFAULT_PAGE_LIMIT).extend({
  status: FineStatusSchema.optional(),
});
export type MemberFinesQuery = z.infer<typeof MemberFinesQuerySchema>;

export const LibrarianFinesQuerySchema = createPaginationQuerySchema(
  LIST_DEFAULT_PAGE_LIMIT,
).extend({
  status: FineStatusSchema.optional(),
  q: OptionalSearchQuerySchema,
});
export type LibrarianFinesQuery = z.infer<typeof LibrarianFinesQuerySchema>;

export const FineBookSummarySchema = z.object({
  id: UuidSchema,
  title: z.string(),
  author: z.string(),
});
export type FineBookSummary = z.infer<typeof FineBookSummarySchema>;

export const FineMemberSummarySchema = z.object({
  id: UuidSchema,
  fullName: z.string(),
  email: z.email(),
});
export type FineMemberSummary = z.infer<typeof FineMemberSummarySchema>;

export const FineLoanSummarySchema = z.object({
  id: UuidSchema,
  borrowedAt: IsoDateTimeSchema,
  dueAt: IsoDateTimeSchema,
  returnedAt: IsoDateTimeSchema.nullable(),
});
export type FineLoanSummary = z.infer<typeof FineLoanSummarySchema>;

export const MemberFineResponseSchema = z.object({
  id: UuidSchema,
  loanId: UuidSchema,
  lateDays: z.number().int().min(1),
  amountEgp: z.number().int().min(1),
  status: FineStatusSchema,
  paidAt: IsoDateTimeSchema.nullable(),
  paidByLibrarianId: UuidSchema.nullable(),
  createdAt: IsoDateTimeSchema,
  book: FineBookSummarySchema,
});
export type MemberFineResponse = z.infer<typeof MemberFineResponseSchema>;

export const LibrarianFineResponseSchema = MemberFineResponseSchema.extend({
  member: FineMemberSummarySchema,
  loan: FineLoanSummarySchema.optional(),
});
export type LibrarianFineResponse = z.infer<typeof LibrarianFineResponseSchema>;

export const MemberFinesSummarySchema = z.object({
  unpaidCount: z.number().int().min(0),
  totalUnpaidEgp: z.number().int().min(0),
});
export type MemberFinesSummary = z.infer<typeof MemberFinesSummarySchema>;

export const MemberFinesListResponseSchema = createPaginatedResponseSchema(
  MemberFineResponseSchema,
).extend({
  summary: MemberFinesSummarySchema,
});
export type MemberFinesListResponse = z.infer<typeof MemberFinesListResponseSchema>;

export const LibrarianFinesListResponseSchema = createPaginatedResponseSchema(
  LibrarianFineResponseSchema,
);
export type LibrarianFinesListResponse = z.infer<typeof LibrarianFinesListResponseSchema>;

export const PayFineResponseSchema = z.object({
  fine: LibrarianFineResponseSchema,
});
export type PayFineResponse = z.infer<typeof PayFineResponseSchema>;
