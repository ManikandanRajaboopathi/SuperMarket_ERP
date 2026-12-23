import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export type ReadinessFailureReason = 'unreachable' | 'timeout' | 'error';

export interface ReadinessResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly reason?: ReadinessFailureReason;
}

/** Upper bound on how long a single readiness call may take. */
export const READINESS_TIMEOUT_MS = 2000;
/** Results are reused for this long so a probe flood cannot create query flood. */
export const READINESS_RESULT_TTL_MS = 1000;

/**
 * Database readiness probe.
 *
 * Guarantees (C2):
 *  - Uses Prisma's parameterised tagged-template `$queryRaw` for a constant
 *    `SELECT 1`; `$queryRawUnsafe` is not used anywhere.
 *  - Bounded response time (`READINESS_TIMEOUT_MS`). The timeout only bounds the
 *    caller's wait — it does **not** cancel the underlying query, and nothing here
 *    claims it does. Cancellation is governed by Prisma's own connection settings.
 *  - At most one probe query is ever in flight. Concurrent callers share the same
 *    probe, fresh results are served from a short TTL cache, and a new query is
 *    never started while a previous one is still pending — so repeated readiness
 *    requests cannot accumulate unbounded pending database work.
 *  - Never throws and never leaks a Prisma message, host, user or database name.
 *
 * The Prisma schema currently has no models, so a successful probe proves
 * **connectivity only** — not migration or schema readiness (Phase 01C adds that).
 */
@Injectable()
export class ReadinessService {
  private probeInFlight: Promise<ReadinessResult> | null = null;
  private queryInFlight: Promise<void> | null = null;
  private lastResult: { at: number; result: ReadinessResult } | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<ReadinessResult> {
    if (this.probeInFlight) {
      return this.probeInFlight;
    }
    if (this.lastResult && Date.now() - this.lastResult.at < READINESS_RESULT_TTL_MS) {
      return this.lastResult.result;
    }
    if (this.queryInFlight) {
      // A previous query has not settled yet: do not start another one. The most
      // recent result is always the failure produced by the timed-out probe.
      return this.lastResult?.result ?? { ok: false, latencyMs: 0, reason: 'error' };
    }

    const startedAt = Date.now();
    const query = this.runQuery();
    this.queryInFlight = query.then(
      () => {
        this.queryInFlight = null;
      },
      () => {
        this.queryInFlight = null;
      },
    );

    const probe = this.raceWithTimeout(query, startedAt).then((result) => {
      this.lastResult = { at: Date.now(), result };
      return result;
    });
    this.probeInFlight = probe.then(
      (result) => {
        this.probeInFlight = null;
        return result;
      },
      (error: unknown) => {
        this.probeInFlight = null;
        throw error;
      },
    );

    return this.probeInFlight;
  }

  private async raceWithTimeout(
    query: Promise<{ ok: boolean }>,
    startedAt: number,
  ): Promise<ReadinessResult> {
    const timedOut = Symbol('readiness-timeout');
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<typeof timedOut>((resolve) => {
      timer = setTimeout(() => resolve(timedOut), READINESS_TIMEOUT_MS);
    });
    try {
      const outcome = await Promise.race([query, timeout]);
      const latencyMs = Date.now() - startedAt;
      if (outcome === timedOut) {
        return { ok: false, latencyMs, reason: 'timeout' };
      }
      return outcome.ok
        ? { ok: true, latencyMs }
        : { ok: false, latencyMs, reason: 'unreachable' };
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  /** Never rejects: the raw Prisma message can embed connection material. */
  private async runQuery(): Promise<{ ok: boolean }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }
}
