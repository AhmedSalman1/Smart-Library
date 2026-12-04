import { z } from 'zod';
import {
  IsoDateTimeSchema,
  LIST_DEFAULT_PAGE_LIMIT,
  OptionalBooleanQuerySchema,
  UuidSchema,
  createPaginatedResponseSchema,
  createPaginationQuerySchema,
} from '../common/index.js';
import { FineStatusSchema, MemberFineResponseSchema } from '../fines/index.js';
import { LoanStatusSchema } from './loans.constants.js';

const OptionalSearchQuerySchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(200, 'VALIDATION_MAX_LENGTH').optional(),
);

export const BorrowBookSchema = z.object({
  bookId: UuidSchema,
});
export type BorrowBookInput = z.infer<typeof BorrowBookSchema>;

export const LoanIdParamSchema = z.object({
  id: UuidSchema,
});
export type LoanIdParam = z.infer<typeof LoanIdParamSchema>;

export const MemberLoansQuerySchema = createPaginationQuerySchema(LIST_DEFAULT_PAGE_LIMIT).extend({
  status: LoanStatusSchema.optional(),
});
export type MemberLoansQuery = z.infer<typeof MemberLoansQuerySchema>;

export const LibrarianLoansQuerySchema = createPaginationQuerySchema(
  LIST_DEFAULT_PAGE_LIMIT,
).extend({
  status: LoanStatusSchema.optional(),
  overdueOnly: OptionalBooleanQuerySchema,
  q: OptionalSearchQuerySchema,
});
export type LibrarianLoansQuery = z.infer<typeof LibrarianLoansQuerySchema>;

export const LoanBookSummarySchema = z.object({
  id: UuidSchema,
  title: z.string(),
  author: z.string(),
  category: z.string(),
});
export type LoanBookSummary = z.infer<typeof LoanBookSummarySchema>;

export const LoanFineSummarySchema = z.object({
  id: UuidSchema,
  lateDays: z.number().int().min(1),
  amountEgp: z.number().int().min(1),
  status: FineStatusSchema,
});
export type LoanFineSummary = z.infer<typeof LoanFineSummarySchema>;

export const LoanMemberSummarySchema = z.object({
  id: UuidSchema,
  fullName: z.string(),
  email: z.email(),
});
export type LoanMemberSummary = z.infer<typeof LoanMemberSummarySchema>;

export const MemberLoanResponseSchema = z.object({
  id: UuidSchema,
  status: LoanStatusSchema,
  borrowedAt: IsoDateTimeSchema,
  dueAt: IsoDateTimeSchema,
  returnedAt: IsoDateTimeSchema.nullable(),
  returnedByLibrarianId: UuidSchema.nullable(),
  isOverdue: z.boolean(),
  liveLateDays: z.number().int().min(0),
  liveAccruedFineEgp: z.number().int().min(0),
  book: LoanBookSummarySchema,
  fine: LoanFineSummarySchema.nullable().optional(),
});
export type MemberLoanResponse = z.infer<typeof MemberLoanResponseSchema>;

export const LibrarianLoanResponseSchema = MemberLoanResponseSchema.extend({
  member: LoanMemberSummarySchema,
});
export type LibrarianLoanResponse = z.infer<typeof LibrarianLoanResponseSchema>;

export const MemberLoansSummarySchema = z.object({
  activeCount: z.number().int().min(0),
  maxConcurrentLoans: z.number().int().min(1),
  overdueCount: z.number().int().min(0),
});
export type MemberLoansSummary = z.infer<typeof MemberLoansSummarySchema>;

export const MemberLoansListResponseSchema = createPaginatedResponseSchema(
  MemberLoanResponseSchema,
).extend({
  summary: MemberLoansSummarySchema,
});
export type MemberLoansListResponse = z.infer<typeof MemberLoansListResponseSchema>;

export const LibrarianLoansListResponseSchema = createPaginatedResponseSchema(
  LibrarianLoanResponseSchema,
);
export type LibrarianLoansListResponse = z.infer<typeof LibrarianLoansListResponseSchema>;

export const BorrowBookResponseSchema = z.object({
  loan: MemberLoanResponseSchema,
});
export type BorrowBookResponse = z.infer<typeof BorrowBookResponseSchema>;

export const ReturnBookResponseSchema = z.object({
  loan: LibrarianLoanResponseSchema,
  fine: MemberFineResponseSchema.nullable(),
});
export type ReturnBookResponse = z.infer<typeof ReturnBookResponseSchema>;
