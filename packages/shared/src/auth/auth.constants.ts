import { z } from 'zod';

export const USER_ROLES = ['MEMBER', 'LIBRARIAN'] as const;

export const UserRoleSchema = z.enum(USER_ROLES);
export type UserRole = z.infer<typeof UserRoleSchema>;
