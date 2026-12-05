import type { ErrorParams } from '@mini-library/shared/common';
import {
  LoginSchema,
  RegisterMemberSchema,
  type LoginInput,
  type RegisterMemberInput,
} from '@mini-library/shared/auth';

import { resolveZodIssues, type ErrorTranslator } from '@/shared/utils';

export function toTranslationValues(
  values?: ErrorParams,
): Record<string, string | number> | undefined {
  if (!values) {
    return undefined;
  }

  const normalized: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(values)) {
    normalized[key] = typeof value === 'boolean' ? String(value) : value;
  }
  return normalized;
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; fieldErrors: Record<string, string> };

export function validateLoginInput(
  input: LoginInput,
  tErrors: ErrorTranslator,
): ValidationResult<LoginInput> {
  const result = LoginSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }

  return {
    success: false,
    fieldErrors: resolveZodIssues(result.error.issues, tErrors),
  };
}

export function validateRegisterInput(
  input: RegisterMemberInput,
  tErrors: ErrorTranslator,
): ValidationResult<RegisterMemberInput> {
  const result = RegisterMemberSchema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }

  return {
    success: false,
    fieldErrors: resolveZodIssues(result.error.issues, tErrors),
  };
}
