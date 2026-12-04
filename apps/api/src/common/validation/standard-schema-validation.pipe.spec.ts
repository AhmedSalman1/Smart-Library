import { HttpStatus, type ArgumentMetadata } from '@nestjs/common';
import { RegisterMemberSchema } from '@mini-library/shared/auth';
import { BookIdParamSchema } from '@mini-library/shared/catalog';
import { describe, expect, it } from 'vitest';
import { DomainException } from '../errors/domain.exception.js';
import { createStandardSchemaValidationPipe } from './standard-schema-validation.pipe.js';

describe('createStandardSchemaValidationPipe', () => {
  const pipe = createStandardSchemaValidationPipe();

  it('validates and transforms valid payloads using Zod v4 Standard Schema', async () => {
    const metadata: ArgumentMetadata = {
      type: 'body',
      schema: RegisterMemberSchema,
    };

    const result = await pipe.transform(
      {
        fullName: '  Sara Ahmed  ',
        email: '  SARA@Example.COM ',
        password: 'StrongPassword123',
      },
      metadata,
    );

    expect(result).toEqual({
      fullName: 'Sara Ahmed',
      email: 'sara@example.com',
      password: 'StrongPassword123',
    });
  });

  it('throws 400 DomainException with machine-readable fieldErrors and params on invalid input', async () => {
    const metadata: ArgumentMetadata = {
      type: 'body',
      schema: RegisterMemberSchema,
    };

    try {
      await pipe.transform(
        {
          fullName: 'A',
          email: 'not-an-email',
          password: 'short',
        },
        metadata,
      );
      expect.fail('Expected pipe.transform to throw DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      const domainError = error as DomainException;
      expect(domainError.getStatus()).toBe(HttpStatus.BAD_REQUEST);
      expect(domainError.toErrorResponse()).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          fieldErrors: {
            fullName: [{ code: 'VALIDATION_MIN_LENGTH', params: { min: 2 } }],
            email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
            password: [{ code: 'VALIDATION_PASSWORD_MIN', params: { min: 8 } }],
          },
        },
      });
    }
  });

  it('maps UUID validation errors to VALIDATION_UUID_INVALID', async () => {
    const metadata: ArgumentMetadata = {
      type: 'param',
      schema: BookIdParamSchema,
    };

    try {
      await pipe.transform({ id: 'invalid-uuid' }, metadata);
      expect.fail('Expected pipe.transform to throw DomainException');
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      const domainError = error as DomainException;
      expect(domainError.toErrorResponse()).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          fieldErrors: {
            id: [{ code: 'VALIDATION_UUID_INVALID' }],
          },
        },
      });
    }
  });

  it('passes values through unchanged when no schema is attached to metadata', async () => {
    const metadata: ArgumentMetadata = { type: 'body' };
    const input = { arbitrary: true };
    await expect(pipe.transform(input, metadata)).resolves.toBe(input);
  });
});
