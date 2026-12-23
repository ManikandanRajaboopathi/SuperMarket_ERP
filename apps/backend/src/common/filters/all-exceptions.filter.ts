import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiErrorCode, codeForStatus, type ApiErrorCodeValue } from '../dto/api-error.codes';
import type { JsonLogger } from '../logger/json-logger.service';
import { redactError, redactText } from '../logger/redact';
import { readRequestId, REQUEST_ID_HEADER, type RequestWithRequestId } from '../middleware/request-id.middleware';

interface DerivedError {
  readonly statusCode: number;
  readonly code: ApiErrorCodeValue;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Body-parser's oversized-entity error (raw-body/bytes `PayloadTooLargeError`):
 * `type: 'entity.too.large'` with a numeric `status`/`statusCode` of 413.
 * Both the type marker and the 413 must match — an arbitrary exception's
 * `status`/`statusCode` alone is never trusted (SR1-OPEN-01).
 */
function isOversizedEntityError(exception: unknown): boolean {
  if (!isRecord(exception)) return false;
  if (exception.type !== 'entity.too.large') return false;
  return exception.status === 413 || exception.statusCode === 413;
}

/**
 * Global exception filter: every failure leaves the process as the API_CONTRACTS
 * error model `{ statusCode, code, message, details?, requestId }` with no stack,
 * no environment value and no credential.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger: JsonLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithRequestId>();
    const requestId = readRequestId(request);

    const derived = this.derive(exception);

    if (requestId !== undefined) {
      response.setHeader(REQUEST_ID_HEADER, requestId);
    }

    if (derived.statusCode >= 500) {
      this.logger.error(
        'request failed',
        JSON.stringify(redactError(exception)),
        'HttpExceptionFilter',
        // Nest's LoggerService signature: (message, trace, context)
      );
    }

    const body: Record<string, unknown> = {
      statusCode: derived.statusCode,
      code: derived.code,
      message: derived.message,
    };
    if (derived.details !== undefined) {
      body.details = derived.details;
    }
    if (requestId !== undefined) {
      body.requestId = requestId;
    }

    response.status(derived.statusCode).json(body);
  }

  private derive(exception: unknown): DerivedError {
    if (!(exception instanceof HttpException)) {
      if (isOversizedEntityError(exception)) {
        return {
          statusCode: 413,
          code: ApiErrorCode.PAYLOAD_TOO_LARGE,
          message: 'Request body exceeds the permitted size',
        };
      }
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: ApiErrorCode.INTERNAL_ERROR,
        message: 'Internal server error',
      };
    }

    const statusCode = exception.getStatus();
    const raw = exception.getResponse();

    // A handler may supply a complete contract already (readiness, isolation gates).
    if (isRecord(raw) && typeof raw.code === 'string' && typeof raw.statusCode === 'number') {
      return {
        statusCode: raw.statusCode,
        code: raw.code as ApiErrorCodeValue,
        message: typeof raw.message === 'string' ? redactText(raw.message) : exception.message,
        details: isRecord(raw.details) ? (raw.details as Record<string, unknown>) : undefined,
      };
    }

    const message = isRecord(raw) && Array.isArray(raw.message) ? raw.message : exception.message;

    if (Array.isArray(message)) {
      const violations = message.map((item) => redactText(String(item)));
      return {
        statusCode,
        code: ApiErrorCode.VALIDATION_FAILED,
        message: 'Request validation failed',
        details: { violations },
      };
    }

    const details =
      isRecord(raw) && isRecord(raw.details)
        ? (raw.details as Record<string, unknown>)
        : undefined;

    return {
      statusCode,
      code: codeForStatus(statusCode),
      message: redactText(String(message)),
      details,
    };
  }
}
