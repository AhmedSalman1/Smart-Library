import {
  ApiErrorResponseSchema,
  type ErrorCode,
  type ErrorParams,
  type FieldErrors,
} from '@mini-library/shared/common';

export interface ApiErrorOptions {
  status: number;
  code: ErrorCode;
  params?: ErrorParams;
  fieldErrors?: FieldErrors;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly params?: ErrorParams;
  readonly fieldErrors?: FieldErrors;

  constructor(options: ApiErrorOptions) {
    super(options.code);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.params = options.params;
    this.fieldErrors = options.fieldErrors;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: RequestInit['body'];
  json?: unknown;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const payload: unknown = await response.json();
      const parsed = ApiErrorResponseSchema.safeParse(payload);
      if (parsed.success) {
        return new ApiError({
          status: response.status,
          code: parsed.data.error.code,
          params: parsed.data.error.params,
          fieldErrors: parsed.data.error.fieldErrors,
        });
      }
    }
  } catch {
    // Fall through to safe default error
  }

  return new ApiError({
    status: response.status,
    code: 'INTERNAL_SERVER_ERROR',
  });
}

export async function apiFetch<T>(input: string, options: ApiFetchOptions = {}): Promise<T> {
  const { json, headers: initHeaders, body: initBody, ...rest } = options;

  const headers = new Headers(initHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  let body = initBody;
  if (json !== undefined) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    body = JSON.stringify(json);
  }

  let response: Response;
  try {
    response = await fetch(input, {
      ...rest,
      headers,
      body,
      credentials: 'include',
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: 'INTERNAL_SERVER_ERROR',
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength === '0') {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
