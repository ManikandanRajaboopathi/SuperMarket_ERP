import { UnsupportedMediaTypeException, VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { TLSSocket } from 'node:tls';
import type { Request, RequestHandler } from 'express';
import { createValidationPipe } from './common/validation.pipe';
import helmet from 'helmet';
import { ApiErrorCode } from './common/dto/api-error.codes';
import { EnvValidationError, validateEnv, type AppConfig } from './common/config/env.validation';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { JsonLogger } from './common/logger/json-logger.service';
import { redactError } from './common/logger/redact';
import { accessLogMiddleware } from './common/middleware/access-log.middleware';
import { requestIdMiddleware } from './common/middleware/request-id.middleware';

function writeLog(fields: Record<string, unknown>): void {
  process.stdout.write(
    `${JSON.stringify({ level: 'error', time: new Date().toISOString(), ...fields })}\n`,
  );
}

/**
 * Configuration failures are reported as one value-free JSON line: variable names
 * and fixed rule text only, never an environment value (C6).
 */
function reportFatal(error: unknown, context: 'Configuration' | 'Bootstrap'): void {
  if (error instanceof EnvValidationError) {
    writeLog({
      level: 'error',
      context: 'Configuration',
      msg: 'startup configuration validation failed',
      code: error.code,
      issues: error.issues,
    });
    return;
  }
  const safe = redactError(error);
  writeLog({
    level: 'error',
    context,
    msg: 'startup failed',
    errorName: safe.name,
    errorMessage: safe.message,
  });
}

/**
 * C3 — security headers follow the *actual* transport of the request, not
 * NODE_ENV. A local production deployment may legitimately run over plain HTTP on
 * an approved LAN; `upgrade-insecure-requests` would break it and HSTS is a no-op
 * there. HTTPS deployments (direct, or TLS terminated by a proxy that reports
 * `X-Forwarded-Proto: https`) keep the complete header set.
 */
function isSecureTransport(req: Request, trustedProxyIp: string | null): boolean {
  if (req.socket instanceof TLSSocket && req.socket.encrypted) return true;
  const peer = req.socket.remoteAddress?.replace(/^::ffff:/, '');
  if (!trustedProxyIp || peer !== trustedProxyIp) return false;
  const proto = req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.trim().toLowerCase() === 'https';
}

function transportAwareSecurityHeaders(trustedProxyIp: string | null): RequestHandler {
  const secure = helmet();
  const plain = helmet({
    strictTransportSecurity: false,
    contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } },
  });
  return (req, res, next) => {
    const apply = isSecureTransport(req, trustedProxyIp) ? secure : plain;
    apply(req, res, next);
  };
}

async function bootstrap(): Promise<void> {
  // Load ConfigModule before validation, but never when importing the HTTP setup in tests.
  const { AppModule } = await import('./app.module');
  // C6 — validation runs against the resolved root environment and always before
  // Nest application initialisation. Failure exits immediately with code 1.
  let config: AppConfig;
  try {
    config = validateEnv(process.env);
  } catch (error) {
    reportFatal(error, 'Configuration');
    process.exit(1);
    return;
  }

  let app: INestApplication;
  try {
    app = await NestFactory.create(AppModule);
  } catch (error) {
    reportFatal(error, 'Bootstrap');
    process.exit(1);
    return;
  }

  const logger = new JsonLogger(config.logLevel);
  app.useLogger(logger);
  configureHttp(app, config, logger);
  app.enableShutdownHooks();

  await app.listen(config.port, config.host);

  logger.log(
    `listening on http://${config.host}:${config.port}/api (mode=${config.runtimeMode}, env=${config.nodeEnv}, swagger=${config.enableSwagger ? 'on' : 'off'}, logLevel=${config.logLevel})`,
    'Bootstrap',
  );
}

const requireIdentityEncoding: RequestHandler = (req, _res, next) => {
  // Keep repeated fields distinct. A single comma-separated list also fails the exact match.
  const values = req.headersDistinct['content-encoding'];
  if (!values || (values.length === 1 && /^identity$/i.test(values[0]))) {
    return next();
  }
  next(new UnsupportedMediaTypeException({
    statusCode: 415,
    code: ApiErrorCode.UNSUPPORTED_CONTENT_ENCODING,
    message: 'Only identity request encoding is supported',
  }));
};

export function configureHttp(app: INestApplication, config: AppConfig, logger: JsonLogger): void {
  app.use(transportAwareSecurityHeaders(config.trustedProxyIp));
  app.use(requestIdMiddleware);

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  app.enableCors({
    origin: (origin, callback) => {
      // No Origin header => non-browser caller (curl, server-to-server, probes).
      if (!origin) {
        callback(null, true);
        return;
      }
      callback(null, config.corsOrigins.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
    exposedHeaders: ['X-Request-Id'],
    maxAge: 600,
  });

  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter(logger));
  app.use(accessLogMiddleware(logger));
  // Nest registers its default body parsers later, during app.init().
  app.use(requireIdentityEncoding);

  if (config.enableSwagger) {
    try {
      const document = SwaggerModule.createDocument(app, {
        openapi: '3.0.0',
        info: {
          title: 'Yaazhi Super Store API',
          version: '0.1.0',
          description:
            'Local authoritative billing & inventory API. Money and quantity values are strings; dates are ISO-8601 in Asia/Kolkata.',
        },
      });
      SwaggerModule.setup('docs', app, document, {
        useGlobalPrefix: true,
        swaggerOptions: { persistAuthorization: true },
      });
    } catch (error) {
      logger.warn(`swagger setup failed: ${redactError(error).message}`, 'Swagger');
    }
  }

}

if (require.main === module) void bootstrap();
