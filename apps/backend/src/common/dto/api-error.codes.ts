/**
 * Stable machine-readable error codes (API_CONTRACTS §2).
 *
 * Domain codes such as `IDEMPOTENCY_KEY_REUSED` are added by the phase that owns
 * them; Phase 01B only ships the foundation codes.
 */
export const ApiErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  BAD_REQUEST: 'BAD_REQUEST',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  UNSUPPORTED_CONTENT_ENCODING: 'UNSUPPORTED_CONTENT_ENCODING',
  UNPROCESSABLE: 'UNPROCESSABLE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  DATABASE_UNAVAILABLE: 'DATABASE_UNAVAILABLE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  CLOUD_RUNTIME_NOT_IMPLEMENTED: 'CLOUD_RUNTIME_NOT_IMPLEMENTED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ApiErrorCodeValue = (typeof ApiErrorCode)[keyof typeof ApiErrorCode];

const STATUS_TO_CODE: Record<number, ApiErrorCodeValue> = {
  400: ApiErrorCode.BAD_REQUEST,
  401: ApiErrorCode.UNAUTHORIZED,
  403: ApiErrorCode.FORBIDDEN,
  404: ApiErrorCode.NOT_FOUND,
  405: ApiErrorCode.METHOD_NOT_ALLOWED,
  409: ApiErrorCode.CONFLICT,
  413: ApiErrorCode.PAYLOAD_TOO_LARGE,
  415: ApiErrorCode.UNSUPPORTED_MEDIA_TYPE,
  422: ApiErrorCode.UNPROCESSABLE,
  429: ApiErrorCode.TOO_MANY_REQUESTS,
  500: ApiErrorCode.INTERNAL_ERROR,
  503: ApiErrorCode.SERVICE_UNAVAILABLE,
};

export function codeForStatus(status: number): ApiErrorCodeValue {
  return STATUS_TO_CODE[status] ?? ApiErrorCode.INTERNAL_ERROR;
}

export interface ApiErrorBody {
  readonly statusCode: number;
  readonly code: ApiErrorCodeValue;
  readonly message: string;
  readonly details?: Record<string, unknown>;
  readonly requestId?: string;
}
