import { z } from 'zod';
import { IsoDateTimeSchema, PASSWORD_MIN_LENGTH, UuidSchema } from '../common/index.js';
import { UserRoleSchema } from './auth.constants.js';

const NormalizedEmailSchema = z
  .string({ error: 'VALIDATION_REQUIRED' })
  .trim()
  .toLowerCase()
  .min(1, 'VALIDATION_REQUIRED')
  .max(255, 'VALIDATION_MAX_LENGTH')
  .pipe(z.email('VALIDATION_EMAIL_INVALID'));

export const RegisterMemberSchema = z.object({
  fullName: z
    .string({ error: 'VALIDATION_REQUIRED' })
    .trim()
    .min(1, 'VALIDATION_REQUIRED')
    .min(2, 'VALIDATION_MIN_LENGTH')
    .max(120, 'VALIDATION_MAX_LENGTH'),
  email: NormalizedEmailSchema,
  password: z
    .string({ error: 'VALIDATION_REQUIRED' })
    .min(1, 'VALIDATION_REQUIRED')
    .min(PASSWORD_MIN_LENGTH, 'VALIDATION_PASSWORD_MIN')
    .max(128, 'VALIDATION_MAX_LENGTH'),
});
export type RegisterMemberInput = z.infer<typeof RegisterMemberSchema>;

export const LoginSchema = z.object({
  email: NormalizedEmailSchema,
  password: z
    .string({ error: 'VALIDATION_REQUIRED' })
    .min(1, 'VALIDATION_REQUIRED')
    .max(128, 'VALIDATION_MAX_LENGTH'),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const UserSchema = z.object({
  id: UuidSchema,
  fullName: z.string(),
  email: z.email(),
  role: UserRoleSchema,
  createdAt: IsoDateTimeSchema,
});
export type User = z.infer<typeof UserSchema>;

export const UserResponseSchema = z.object({
  user: UserSchema,
});
export type UserResponse = z.infer<typeof UserResponseSchema>;
