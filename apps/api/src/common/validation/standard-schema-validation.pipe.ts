import {
  HttpStatus,
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';
import {
  ErrorCodeSchema,
  PASSWORD_MIN_LENGTH,
  type ErrorCode,
  type ErrorParams,
  type FieldErrorItem,
  type FieldErrors,
} from '@mini-library/shared/common';
import { DomainException } from '../errors/domain.exception.js';

type StandardSchemaIssue = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0][number];

interface ZodLikeIssue extends StandardSchemaIssue {
  readonly code?: string;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly format?: string;
  readonly input?: unknown;
}

function formatIssuePath(path: StandardSchemaIssue['path']): string {
  if (!path || path.length === 0) {
    return '_root';
  }

  return path
    .map((segment) => {
      if (typeof segment === 'object' && segment !== null && 'key' in segment) {
        return String(segment.key);
      }
      return String(segment);
    })
    .join('.');
}

function resolveErrorCode(issue: ZodLikeIssue): ErrorCode {
  const parsed = ErrorCodeSchema.safeParse(issue.message);
  if (parsed.success) {
    return parsed.data;
  }

  if (issue.code === 'invalid_type' && issue.input === undefined) {
    return 'VALIDATION_REQUIRED';
  }

  if (issue.code === 'too_small') {
    return 'VALIDATION_MIN_LENGTH';
  }

  if (issue.code === 'too_big') {
    return 'VALIDATION_MAX_LENGTH';
  }

  if (issue.code === 'invalid_format') {
    if (issue.format === 'email') {
      return 'VALIDATION_EMAIL_INVALID';
    }
    if (issue.format === 'uuid') {
      return 'VALIDATION_UUID_INVALID';
    }
  }

  return 'VALIDATION_ERROR';
}

function resolveErrorParams(code: ErrorCode, issue: ZodLikeIssue): ErrorParams | undefined {
  if (code === 'VALIDATION_PASSWORD_MIN') {
    return {
      min: typeof issue.minimum === 'number' ? issue.minimum : PASSWORD_MIN_LENGTH,
    };
  }

  if (code === 'VALIDATION_MIN_LENGTH' && typeof issue.minimum === 'number') {
    return { min: issue.minimum };
  }

  if (code === 'VALIDATION_MAX_LENGTH' && typeof issue.maximum === 'number') {
    return { max: issue.maximum };
  }

  return undefined;
}

export function mapStandardSchemaIssuesToFieldErrors(
  issues: readonly StandardSchemaIssue[],
): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const rawIssue of issues) {
    const issue = rawIssue as ZodLikeIssue;
    const field = formatIssuePath(issue.path);
    const code = resolveErrorCode(issue);
    const params = resolveErrorParams(code, issue);

    const item: FieldErrorItem = params ? { code, params } : { code };
    const existing = fieldErrors[field] ?? [];

    const isDuplicate = existing.some(
      (entry) =>
        entry.code === item.code &&
        JSON.stringify(entry.params ?? null) === JSON.stringify(item.params ?? null),
    );

    if (!isDuplicate) {
      fieldErrors[field] = [...existing, item];
    }
  }

  return fieldErrors;
}

export function createStandardSchemaValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    transform: true,
    exceptionFactory: (issues) => {
      const fieldErrors = mapStandardSchemaIssuesToFieldErrors(issues);
      return new DomainException(
        'VALIDATION_ERROR',
        HttpStatus.BAD_REQUEST,
        undefined,
        fieldErrors,
      );
    },
  });
}
