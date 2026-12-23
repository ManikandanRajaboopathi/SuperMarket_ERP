import {
  Controller,
  Get,
  HttpStatus,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReadinessService } from './readiness.service';

const SERVICE_NAME = 'billing-inventory-backend';

/**
 * Health surface.
 *
 *  - `GET /api/health`        legacy contract, same field names, service name and
 *                             ISO-8601 timestamp format; **never touches the
 *                             database** (Render health check path).
 *  - `GET /api/health/live`   liveness — process is up, independent of the database.
 *  - `GET /api/health/ready`  readiness — real `SELECT 1`, 200 or 503.
 *
 * All three are version-neutral so they remain at `/api/health*` once URI
 * versioning puts every other route under `/api/v1/`.
 */
@ApiTags('health')
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(private readonly readiness: ReadinessService) {}

  @Get()
  @ApiOperation({ summary: 'Legacy health probe (no database dependency)' })
  legacyHealth() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('live')
  @ApiOperation({ summary: 'Liveness — independent of database availability' })
  liveness() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness — real database connectivity check, bounded response time' })
  async readinessProbe(): Promise<unknown> {
    const result = await this.readiness.check();

    if (result.ok) {
      return {
        status: 'ready',
        service: SERVICE_NAME,
        timestamp: new Date().toISOString(),
        // The Prisma schema has no models yet: this proves connectivity only.
        scope: 'connectivity',
        checks: {
          database: { status: 'up', latencyMs: result.latencyMs },
        },
      };
    }

    // Shaped as a complete API_CONTRACTS error body; the global exception filter
    // passes it through unchanged and attaches the correlation id.
    throw new ServiceUnavailableException({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database is not reachable',
      details: {
        checks: { database: { status: 'down', reason: result.reason ?? 'error' } },
      },
    });
  }
}
