import { ERROR_CODES, type ErrorCode, type ErrorParams } from '@mini-library/shared/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import arMessages from '../../../messages/ar.json';
import enMessages from '../../../messages/en.json';
import { ApiError } from '@/shared/api';

import {
  resolveApiError,
  resolveErrorMessage,
  resolveFieldErrors,
  resolveZodIssues,
} from './error-i18n';

const mockT = (code: ErrorCode, params?: ErrorParams): string => {
  const template = enMessages.errors[code];
  if (!params) {
    return template;
  }
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template,
  );
};

describe('i18n message dictionary parity', () => {
  it('contains matching error keys in en.json and ar.json for every ERROR_CODES entry', () => {
    const enErrorKeys = Object.keys(enMessages.errors).sort();
    const arErrorKeys = Object.keys(arMessages.errors).sort();
    const expectedKeys = [...ERROR_CODES].sort();

    expect(enErrorKeys).toEqual(expectedKeys);
    expect(arErrorKeys).toEqual(expectedKeys);

    for (const code of ERROR_CODES) {
      expect(enMessages.errors[code].trim().length).toBeGreaterThan(0);
      expect(arMessages.errors[code].trim().length).toBeGreaterThan(0);
    }
  });

  it('keeps top-level and nested namespace keys in parity between en.json and ar.json', () => {
    const enNamespaces = Object.keys(enMessages).sort();
    const arNamespaces = Object.keys(arMessages).sort();
    expect(arNamespaces).toEqual(enNamespaces);

    for (const ns of enNamespaces as Array<keyof typeof enMessages>) {
      expect(Object.keys(arMessages[ns]).sort()).toEqual(Object.keys(enMessages[ns]).sort());
    }
  });
});

describe('error-i18n helpers', () => {
  it('resolves error code with interpolation params', () => {
    const message = resolveErrorMessage(
      { code: 'LOAN_LIMIT_REACHED', params: { max: 3 } },
      mockT,
    );
    expect(message).toBe('You have reached the maximum of 3 concurrent active loans.');
  });

  it('resolves fieldErrors using the first error item per field', () => {
    const resolved = resolveFieldErrors(
      {
        email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
        password: [{ code: 'VALIDATION_PASSWORD_MIN', params: { min: 8 } }],
      },
      mockT,
    );

    expect(resolved).toEqual({
      email: 'Please enter a valid email address.',
      password: 'Password must be at least 8 characters long.',
    });
  });

  it('maps Zod v4 validation issues to localized field errors', () => {
    const schema = z.object({
      email: z.email(),
      password: z.string().min(8, { error: 'VALIDATION_PASSWORD_MIN' }),
      fullName: z.string().min(1),
    });

    const parsed = schema.safeParse({
      email: 'not-an-email',
      password: '123',
      fullName: '',
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const resolved = resolveZodIssues(parsed.error.issues, mockT);
      expect(resolved).toEqual({
        email: 'Please enter a valid email address.',
        password: 'Password must be at least 8 characters long.',
        fullName: 'This field is required.',
      });
    }
  });

  it('resolves ApiError and unknown errors safely', () => {
    const apiErr = new ApiError({
      status: 400,
      code: 'VALIDATION_ERROR',
      fieldErrors: { email: [{ code: 'VALIDATION_REQUIRED' }] },
    });

    expect(resolveApiError(apiErr, mockT)).toEqual({
      message: 'Please check the highlighted fields and try again.',
      fieldErrors: { email: 'This field is required.' },
    });

    expect(resolveApiError(new Error('boom'), mockT)).toEqual({
      message: 'Something went wrong. Please try again later.',
      fieldErrors: {},
    });
  });
});
