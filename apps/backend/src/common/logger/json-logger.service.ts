import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import type { LogLevel } from '../config/env.validation';
import { redactError, redactText, redactValue } from './redact';

const LEVEL_ORDER: Record<LogLevel, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

export interface LogRecord {
  readonly level: LogLevel;
  readonly time: string;
  readonly context: string;
  readonly msg: string;
  readonly [key: string]: unknown;
}

/**
 * Structured JSON-lines logger (one object per line) with mandatory secret
 * redaction. Deliberately implemented on Nest's own `LoggerService` contract so no
 * extra logging package is required (ADR-020 / ADR-026).
 */
@Injectable()
export class JsonLogger implements NestLoggerService {
  private readonly threshold: number;

  constructor(level: LogLevel = 'info') {
    this.threshold = LEVEL_ORDER[level] ?? LEVEL_ORDER.info;
  }

  log(message: unknown, context?: string): void {
    this.write('info', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    const record: Record<string, unknown> = {};
    if (trace) {
      record.trace = redactText(trace);
    }
    this.write('error', message, context, record);
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    // Verbose maps onto debug: the configured level already caps output.
    this.write('debug', message, context);
  }

  logRecord(record: Partial<LogRecord> & { msg: string }): void {
    const level = (record.level ?? 'info') as LogLevel;
    this.emit(level, record);
  }

  private write(
    level: LogLevel,
    message: unknown,
    context?: string,
    extra: Record<string, unknown> = {},
  ): void {
    if (LEVEL_ORDER[level] > this.threshold) {
      return;
    }
    const base: Record<string, unknown> =
      typeof message === 'string'
        ? { msg: redactText(message) }
        : { msg: '[structured]', data: redactValue(message) };
    this.emit(level, {
      ...base,
      ...extra,
      context: context ?? 'Application',
    });
  }

  private emit(level: LogLevel, fields: Record<string, unknown>): void {
    const record: LogRecord = {
      level,
      time: new Date().toISOString(),
      context: 'Application',
      ...fields,
    } as LogRecord;
    const safe = redactValue(record) as LogRecord;
    process.stdout.write(`${JSON.stringify(safe)}\n`);
  }
}

/** Shared instance used by the bootstrap path before dependency injection exists. */
export function createJsonLogger(level: LogLevel): JsonLogger {
  return new JsonLogger(level);
}

export { redactError };
