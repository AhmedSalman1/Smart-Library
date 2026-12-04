import {
  type ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiErrorResponseSchema } from '@mini-library/shared/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomainException } from './domain.exception.js';
import { HttpErrorFilter } from './http-error.filter.js';

function createMockHost() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('HttpErrorFilter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats DomainException with code and params into the unified error envelope', () => {
    const filter = new HttpErrorFilter();
    const { host, status, json } = createMockHost();

    filter.catch(
      new DomainException('LOAN_LIMIT_REACHED', HttpStatus.CONFLICT, { max: 3 }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    const body = json.mock.calls[0]?.[0];
    expect(body).toEqual({
      error: {
        code: 'LOAN_LIMIT_REACHED',
        params: { max: 3 },
      },
    });
    expect(ApiErrorResponseSchema.safeParse(body).success).toBe(true);
  });

  it('formats DomainException with fieldErrors into the unified error envelope', () => {
    const filter = new HttpErrorFilter();
    const { host, status, json } = createMockHost();

    filter.catch(
      new DomainException('VALIDATION_ERROR', HttpStatus.BAD_REQUEST, undefined, {
        email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
      }),
      host,
    );

    expect(status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: {
          email: [{ code: 'VALIDATION_EMAIL_INVALID' }],
        },
      },
    });
  });

  it('maps generic NestJS HttpExceptions without leaking English prose', () => {
    const filter = new HttpErrorFilter();

    const unauth = createMockHost();
    filter.catch(new UnauthorizedException('Some English text'), unauth.host);
    expect(unauth.status).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
    expect(unauth.json).toHaveBeenCalledWith({ error: { code: 'UNAUTHENTICATED' } });

    const forbidden = createMockHost();
    filter.catch(new ForbiddenException('Forbidden resource'), forbidden.host);
    expect(forbidden.status).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(forbidden.json).toHaveBeenCalledWith({ error: { code: 'FORBIDDEN_ROLE' } });

    const badRequest = createMockHost();
    filter.catch(new BadRequestException('Bad input'), badRequest.host);
    expect(badRequest.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(badRequest.json).toHaveBeenCalledWith({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('maps unexpected errors to 500 INTERNAL_SERVER_ERROR without leaking details', () => {
    const loggerSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const filter = new HttpErrorFilter();
    const { host, status, json } = createMockHost();

    filter.catch(new Error('sensitive database stack trace'), host);

    expect(loggerSpy).toHaveBeenCalledOnce();
    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
      },
    });
  });
});
