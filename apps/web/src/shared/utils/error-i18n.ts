import {
  ErrorCodeSchema,
  type ErrorCode,
  type ErrorParams,
  type FieldErrorItem,
  type FieldErrors,
} from '@mini-library/shared/common';
import type { z } from 'zod';

import { ApiError } from '@/shared/api';

export type ErrorTranslator = (key: ErrorCode, values?: ErrorParams) => string;

export function isErrorCode(value: string): value is ErrorCode {
  return ErrorCodeSchema.safeParse(value).success;
}

export function resolveErrorMessage(
  error: { code: ErrorCode; params?: ErrorParams },
  t: ErrorTranslator,
): string {
  return t(error.code, error.params);
}

export function resolveFieldErrors(
  fieldErrors: FieldErrors | undefined,
  t: ErrorTranslator,
): Record<string, string> {
  if (!fieldErrors) {
    return {};
  }

  const resolved: Record<string, string> = {};
  for (const [field, items] of Object.entries(fieldErrors)) {
    const first = items[0];
    if (first) {
      resolved[field] = resolveErrorMessage(first, t);
    }
  }
  return resolved;
}

export function mapZodIssueToErrorItem(issue: z.core.$ZodIssue): FieldErrorItem {
  if (isErrorCode(issue.message)) {
    const params: ErrorParams = {};
    if ('minimum' in issue && typeof issue.minimum === 'number') {
      params.min = issue.minimum;
    }
    if ('maximum' in issue && typeof issue.maximum === 'number') {
      params.max = issue.maximum;
    }
    return Object.keys(params).length > 0
      ? { code: issue.message, params }
      : { code: issue.message };
  }

  switch (issue.code) {
    case 'too_small': {
      const min = typeof issue.minimum === 'number' ? issue.minimum : undefined;
      if (min === 1) {
        return { code: 'VALIDATION_REQUIRED' };
      }
      return min !== undefined
        ? { code: 'VALIDATION_MIN_LENGTH', params: { min } }
        : { code: 'VALIDATION_REQUIRED' };
    }
    case 'too_big': {
      const max = typeof issue.maximum === 'number' ? issue.maximum : undefined;
      return max !== undefined
        ? { code: 'VALIDATION_MAX_LENGTH', params: { max } }
        : { code: 'VALIDATION_ERROR' };
    }
    case 'invalid_format': {
      if (issue.format === 'email') {
        return { code: 'VALIDATION_EMAIL_INVALID' };
      }
      if (issue.format === 'uuid') {
        return { code: 'VALIDATION_UUID_INVALID' };
      }
      return { code: 'VALIDATION_ERROR' };
    }
    case 'invalid_type': {
      return { code: 'VALIDATION_REQUIRED' };
    }
    default: {
      return { code: 'VALIDATION_ERROR' };
    }
  }
}

export function resolveZodIssues(
  issues: readonly z.core.$ZodIssue[],
  t: ErrorTranslator,
): Record<string, string> {
  const resolved: Record<string, string> = {};

  for (const issue of issues) {
    const field = issue.path.length > 0 ? issue.path.join('.') : '_root';
    if (resolved[field] === undefined) {
      const item = mapZodIssueToErrorItem(issue);
      resolved[field] = resolveErrorMessage(item, t);
    }
  }

  return resolved;
}

export function resolveApiError(
  error: unknown,
  t: ErrorTranslator,
): { message: string; fieldErrors: Record<string, string> } {
  if (error instanceof ApiError) {
    return {
      message: resolveErrorMessage({ code: error.code, params: error.params }, t),
      fieldErrors: resolveFieldErrors(error.fieldErrors, t),
    };
  }

  return {
    message: resolveErrorMessage({ code: 'INTERNAL_SERVER_ERROR' }, t),
    fieldErrors: {},
  };
}
