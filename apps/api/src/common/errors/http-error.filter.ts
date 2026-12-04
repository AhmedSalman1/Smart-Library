import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  ApiErrorResponseSchema,
  type ApiErrorResponse,
  type ErrorCode,
} from '@mini-library/shared/common';
import type { Response } from 'express';
import { DomainException } from './domain.exception.js';

function mapHttpStatusToErrorCode(status: number): ErrorCode {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'VALIDATION_ERROR';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHENTICATED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN_ROLE';
    default:
      return 'INTERNAL_SERVER_ERROR';
  }
}

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof DomainException) {
      response.status(exception.getStatus()).json(exception.toErrorResponse());
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const rawResponse = exception.getResponse();
      const parsed = ApiErrorResponseSchema.safeParse(rawResponse);

      if (parsed.success) {
        response.status(status).json(parsed.data);
        return;
      }

      if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
        this.logger.error('Unhandled HTTP 5xx exception', exception.stack);
        const body: ApiErrorResponse = {
          error: { code: 'INTERNAL_SERVER_ERROR' },
        };
        response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
        return;
      }

      const body: ApiErrorResponse = {
        error: { code: mapHttpStatusToErrorCode(status) },
      };
      response.status(status).json(body);
      return;
    }

    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error(`Unexpected non-Error exception: ${String(exception)}`);
    }

    const body: ApiErrorResponse = {
      error: { code: 'INTERNAL_SERVER_ERROR' },
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
