import type { NextFunction, Request, Response } from 'express';
import type { JsonLogger } from '../logger/json-logger.service';
import { readRequestId } from './request-id.middleware';

const QUIET_PATHS = new Set(['/api/health', '/api/health/live']);

/**
 * Access log written from an Express middleware rather than a Nest interceptor.
 *
 * Deliberate: this repository carries two physical copies of `rxjs` (a
 * pre-existing lockfile state), so importing `rxjs/operators` here would mix two
 * library instances at runtime. A middleware needs no `rxjs` import at all.
 *
 * One structured line per completed response — including error responses, because
 * `finish` fires after the exception filter has written the body.
 */
export function accessLogMiddleware(logger: JsonLogger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const started = process.hrtime.bigint();
    const quiet = QUIET_PATHS.has(req.path);

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      logger.logRecord({
        level: quiet ? 'debug' : 'info',
        msg: 'request',
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
        requestId: readRequestId(req),
      });
    });

    next();
  };
}
