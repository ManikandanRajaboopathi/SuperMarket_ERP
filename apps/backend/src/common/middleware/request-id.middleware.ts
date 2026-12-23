import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'X-Request-Id';
const INBOUND_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[A-Za-z0-9._:-]{1,128}$/;

export interface RequestWithRequestId extends Request {
  requestId?: string;
}

/**
 * Correlation IDs: accept a caller-supplied `X-Request-Id` only when it is a short
 * safe token, otherwise mint a UUID. The value is echoed on the response so a
 * client, a log line and an error body can always be joined up.
 */
export function requestIdMiddleware(
  req: RequestWithRequestId,
  res: Response,
  next: NextFunction,
): void {
  const inbound = req.headers[INBOUND_HEADER];
  const candidate = Array.isArray(inbound) ? inbound[0] : inbound;
  const requestId =
    candidate !== undefined && SAFE_REQUEST_ID.test(candidate) ? candidate : randomUUID();
  req.requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
}

export function readRequestId(req: Partial<RequestWithRequestId>): string | undefined {
  return req.requestId;
}
