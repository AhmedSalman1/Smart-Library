import { describe, expect, it } from 'vitest';

import type { ErrorTranslator } from '@/shared/utils';

import { validateLoginInput, validateRegisterInput } from './validation';

const mockT: ErrorTranslator = (code, values) =>
  values ? `${code}:${JSON.stringify(values)}` : code;

describe('auth form validation helpers', () => {
  it('validates and normalizes valid login input', () => {
    const result = validateLoginInput(
      { email: '  User@Example.COM ', password: 'Password123!' },
      mockT,
    );

    expect(result).toEqual({
      success: true,
      data: { email: 'user@example.com', password: 'Password123!' },
    });
  });

  it('maps invalid login input to localized field errors', () => {
    const result = validateLoginInput({ email: 'not-an-email', password: '' }, mockT);

    expect(result).toEqual({
      success: false,
      fieldErrors: {
        email: 'VALIDATION_EMAIL_INVALID',
        password: 'VALIDATION_REQUIRED:{"min":1}',
      },
    });
  });

  it('validates and normalizes valid member registration input', () => {
    const result = validateRegisterInput(
      { fullName: '  Sara Ahmed  ', email: 'SARA@Example.com', password: 'Password123!' },
      mockT,
    );

    expect(result).toEqual({
      success: true,
      data: {
        fullName: 'Sara Ahmed',
        email: 'sara@example.com',
        password: 'Password123!',
      },
    });
  });

  it('maps invalid registration input including minimum password length with params', () => {
    const result = validateRegisterInput(
      { fullName: 'A', email: 'bad', password: 'short' },
      mockT,
    );

    expect(result).toEqual({
      success: false,
      fieldErrors: {
        fullName: 'VALIDATION_MIN_LENGTH:{"min":2}',
        email: 'VALIDATION_EMAIL_INVALID',
        password: 'VALIDATION_PASSWORD_MIN:{"min":8}',
      },
    });
  });
});
