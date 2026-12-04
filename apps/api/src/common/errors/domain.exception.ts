import { HttpException, type HttpStatus } from '@nestjs/common';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ErrorCode,
  ErrorParams,
  FieldErrors,
} from '@mini-library/shared/common';

function buildErrorResponse(
  code: ErrorCode,
  params?: ErrorParams,
  fieldErrors?: FieldErrors,
): ApiErrorResponse {
  const detail: ApiErrorDetail = { code };

  if (params && Object.keys(params).length > 0) {
    detail.params = params;
  }

  if (fieldErrors && Object.keys(fieldErrors).length > 0) {
    detail.fieldErrors = fieldErrors;
  }

  return { error: detail };
}

export class DomainException extends HttpException {
  readonly code: ErrorCode;
  readonly params: ErrorParams | undefined;
  readonly fieldErrors: FieldErrors | undefined;

  constructor(
    code: ErrorCode,
    status: HttpStatus,
    params?: ErrorParams,
    fieldErrors?: FieldErrors,
  ) {
    super(buildErrorResponse(code, params, fieldErrors), status);
    this.code = code;
    this.params = params;
    this.fieldErrors = fieldErrors;
  }

  toErrorResponse(): ApiErrorResponse {
    return buildErrorResponse(this.code, this.params, this.fieldErrors);
  }
}
