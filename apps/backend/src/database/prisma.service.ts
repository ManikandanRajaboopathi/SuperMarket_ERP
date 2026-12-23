import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { redactError } from '../common/logger/redact';

/**
 * Prisma lifecycle wrapper.
 *
 * A database outage must never terminate the application process (C2): liveness
 * and the legacy `/api/health` endpoint have to keep answering, and readiness
 * reports 503 instead. Both hooks therefore swallow and redact connection
 * failures rather than rethrowing them.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      return;
    }
    try {
      await this.$connect();
    } catch (error) {
      const safe = redactError(error);
      process.stdout.write(
        `${JSON.stringify({
          level: 'warn',
          time: new Date().toISOString(),
          context: 'PrismaService',
          msg: 'database unavailable at startup; continuing without a live connection',
          errorName: safe.name,
        })}\n`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!process.env.DATABASE_URL) {
      return;
    }
    try {
      await this.$disconnect();
    } catch {
      // Best effort on shutdown; never block or fail the process.
    }
  }
}
