import { z } from 'zod';

export const LOAN_STATUSES = ['ACTIVE', 'RETURNED'] as const;

export const LoanStatusSchema = z.enum(LOAN_STATUSES);
export type LoanStatus = z.infer<typeof LoanStatusSchema>;
