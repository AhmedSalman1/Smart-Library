import { z } from 'zod';

export const ERROR_CODES = [
  // Auth
  'INVALID_CREDENTIALS',
  'UNAUTHENTICATED',
  'TOKEN_EXPIRED',
  'FORBIDDEN_ROLE',
  'EMAIL_ALREADY_EXISTS',
  // Catalog
  'BOOK_NOT_FOUND',
  'BOOK_OUT_OF_STOCK',
  // Loans
  'LOAN_NOT_FOUND',
  'LOAN_LIMIT_REACHED',
  'DUPLICATE_ACTIVE_LOAN',
  'OVERDUE_LOANS_BLOCKED',
  'UNPAID_FINES_BLOCKED',
  'LOAN_ALREADY_RETURNED',
  // Fines
  'FINE_NOT_FOUND',
  'FINE_ALREADY_PAID',
  // Validation
  'VALIDATION_ERROR',
  'VALIDATION_REQUIRED',
  'VALIDATION_EMAIL_INVALID',
  'VALIDATION_PASSWORD_MIN',
  'VALIDATION_MIN_LENGTH',
  'VALIDATION_MAX_LENGTH',
  'VALIDATION_UUID_INVALID',
  // System
  'INTERNAL_SERVER_ERROR',
] as const;

export const ErrorCodeSchema = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorParamsSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean()]),
);
export type ErrorParams = z.infer<typeof ErrorParamsSchema>;

export const FieldErrorItemSchema = z.object({
  code: ErrorCodeSchema,
  params: ErrorParamsSchema.optional(),
});
export type FieldErrorItem = z.infer<typeof FieldErrorItemSchema>;

export const FieldErrorsSchema = z.record(z.string(), z.array(FieldErrorItemSchema));
export type FieldErrors = z.infer<typeof FieldErrorsSchema>;

export const ApiErrorDetailSchema = z.object({
  code: ErrorCodeSchema,
  params: ErrorParamsSchema.optional(),
  fieldErrors: FieldErrorsSchema.optional(),
});
export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;

export const ApiErrorResponseSchema = z.object({
  error: ApiErrorDetailSchema,
});
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
