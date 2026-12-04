import { z } from 'zod';

export const FINE_STATUSES = ['UNPAID', 'PAID'] as const;

export const FineStatusSchema = z.enum(FINE_STATUSES);
export type FineStatus = z.infer<typeof FineStatusSchema>;
