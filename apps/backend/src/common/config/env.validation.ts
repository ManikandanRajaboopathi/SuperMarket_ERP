/**
 * Phase 01B environment validation.
 *
 * This module is intentionally **dependency-free and side-effect free** so that it
 * can be executed directly by Node's built-in test runner without a build step and
 * without installing a test framework (ADR-021 keeps jest in Phase 01D).
 *
 * Security contract (C6):
 *  - No raw environment value is ever placed in an issue, a rule, a message or a
 *    stack trace. Only variable NAMES and fixed rule text are reported.
 *  - In `local` runtime mode `CLOUD_DATABASE_URL` is never read, parsed, validated
 *    or connected to. Cloud credentials are not part of this contract at all.
 *
 * Runtime isolation contract (C4):
 *  - `APP_RUNTIME_MODE` defaults to `local`.
 *  - `local` rejects public/cloud database targets in development AND production.
 *  - `cloud` fails closed until the dedicated cloud runtime is implemented.
 */

import { isIPv4 } from 'node:net';

export type RuntimeMode = 'local' | 'cloud';
export type NodeEnvironment = 'development' | 'test' | 'production';
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface EnvIssue {
  readonly variable: string;
  readonly rule: string;
}

export interface AppConfig {
  readonly nodeEnv: NodeEnvironment;
  readonly runtimeMode: RuntimeMode;
  readonly port: number;
  readonly host: string;
  readonly trustedProxyIp: string | null;
  readonly timeZone: string;
  readonly databaseUrl: string;
  readonly shadowDatabaseUrl: string | null;
  readonly enableCloudSim: boolean;
  readonly enableSwagger: boolean;
  readonly logLevel: LogLevel;
  readonly corsOrigins: readonly string[];
  readonly geminiApiKey: string | null;
}

export const ENV_VALIDATION_FAILED = 'ENV_VALIDATION_FAILED';
export const CLOUD_RUNTIME_NOT_IMPLEMENTED = 'CLOUD_RUNTIME_NOT_IMPLEMENTED';

const NODE_ENVIRONMENTS: readonly string[] = ['development', 'test', 'production'];
const RUNTIME_MODES: readonly string[] = ['local', 'cloud'];
const LOG_LEVELS: readonly string[] = ['error', 'warn', 'info', 'debug'];
const TIME_ZONE = 'Asia/Kolkata';
const DEFAULT_LOCAL_CORS_ORIGINS: readonly string[] = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const CONNECTION_SCHEMES: readonly string[] = ['postgres:', 'postgresql:'];
const HOST_OVERRIDE_PARAMS: readonly string[] = ['host', 'hostaddr'];
const TRUE_WORDS: readonly string[] = ['true', '1', 'yes', 'on'];
const FALSE_WORDS: readonly string[] = ['false', '0', 'no', 'off'];

export class EnvValidationError extends Error {
  readonly code: string;
  readonly issues: readonly EnvIssue[];

  constructor(code: string, issues: readonly EnvIssue[]) {
    super(`${code}: ${issues.map((issue) => `${issue.variable} - ${issue.rule}`).join('; ')}`);
    this.name = 'EnvValidationError';
    this.code = code;
    this.issues = issues;
    // Compact, value-free stack: configuration failures are reported as a single
    // line so that no environment value can ever leak through a stack frame.
    this.stack = `${this.name}: ${this.message}`;
  }
}

export type RawEnvironment = Record<string, string | undefined>;

function text(raw: RawEnvironment, key: string): string | undefined {
  const value = raw[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  const trimmed = String(value).trim();
  return trimmed === '' ? undefined : trimmed;
}

function toBoolean(value: string): boolean | null {
  const normalised = value.toLowerCase();
  if (TRUE_WORDS.includes(normalised)) {
    return true;
  }
  if (FALSE_WORDS.includes(normalised)) {
    return false;
  }
  return null;
}

function parseConnectionUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return CONNECTION_SCHEMES.includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

/**
 * Approved local/LAN database targets (C4): literal `localhost`, loopback IPs and
 * RFC1918 private IP literals. Hostnames are deliberately NOT accepted so that a
 * public or cloud hostname can never slip through a DNS lookup, and so that local
 * startup never depends on external name resolution.
 */
export function isApprovedLocalDatabaseHost(hostname: string): boolean {
  let host = hostname.trim().toLowerCase();
  if (host.startsWith('[') && host.endsWith(']')) {
    host = host.slice(1, -1);
  }
  if (host === 'localhost') {
    return true;
  }
  if (host === '::1' || host === '0:0:0:0:0:0:0:1') {
    return true;
  }
  const ipv4Mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(host);
  const candidate = ipv4Mapped ? ipv4Mapped[1] : host;
  const octets = candidate.split('.');
  if (octets.length !== 4) {
    return false;
  }
  if (!octets.every((octet) => /^\d{1,3}$/.test(octet) && Number(octet) <= 255)) {
    return false;
  }
  const first = Number(octets[0]);
  const second = Number(octets[1]);
  if (first === 127) {
    return true; // 127.0.0.0/8
  }
  if (first === 10) {
    return true; // 10.0.0.0/8
  }
  if (first === 192 && second === 168) {
    return true; // 192.168.0.0/16
  }
  if (first === 172 && second >= 16 && second <= 31) {
    return true; // 172.16.0.0/12
  }
  return false;
}

/** Connection options that would let a caller redirect the validated host. */
export function hasHostOverrideOption(url: URL): boolean {
  for (const key of url.searchParams.keys()) {
    if (HOST_OVERRIDE_PARAMS.includes(key.toLowerCase())) {
      return true;
    }
  }
  return false;
}

/**
 * Stable identity for a connection URL. `URL#origin` cannot be used because it is
 * `null` for non-special schemes such as `postgres:`.
 */
export function connectionIdentity(url: URL): string {
  return `${url.protocol}//${url.host}${url.pathname}`;
}

function normaliseOrigin(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null;
  }
  if (url.pathname !== '/' || url.search !== '' || url.hash !== '') {
    return null;
  }
  return url.origin;
}

function validateDatabaseTarget(
  rawValue: string,
  variable: string,
  record: (variable: string, rule: string) => void,
): URL | null {
  const url = parseConnectionUrl(rawValue);
  if (url === null) {
    record(variable, 'must be a postgresql:// or postgres:// connection URL');
    return null;
  }
  if (hasHostOverrideOption(url)) {
    record(
      variable,
      'must not contain host or hostaddr query options that bypass the validated database host',
    );
  }
  if (!isApprovedLocalDatabaseHost(url.hostname)) {
    record(
      variable,
      'host must be an approved local/LAN target: localhost, a loopback IP, or an RFC1918 private IP literal (10/8, 172.16/12, 192.168/16)',
    );
  }
  return url;
}

/**
 * Validate the resolved root environment configuration.
 *
 * `raw` is expected to be the effective process environment (root `.env` values
 * already merged with the real process environment, process environment winning),
 * which is what `ConfigModule.forRoot()` resolves before Nest initialisation.
 */
export function validateEnv(raw: RawEnvironment): AppConfig {
  const issues: EnvIssue[] = [];
  const record = (variable: string, rule: string): void => void issues.push({ variable, rule });

  const modeRaw = text(raw, 'APP_RUNTIME_MODE') ?? 'local';
  if (!RUNTIME_MODES.includes(modeRaw)) {
    throw new EnvValidationError(ENV_VALIDATION_FAILED, [
      { variable: 'APP_RUNTIME_MODE', rule: "must be 'local' or 'cloud'" },
    ]);
  }
  const runtimeMode = modeRaw as RuntimeMode;

  // Cloud runtime: fail closed before any other configuration is evaluated and
  // before Prisma is ever constructed. Implemented in Phase 01F.
  if (runtimeMode === 'cloud') {
    throw new EnvValidationError(CLOUD_RUNTIME_NOT_IMPLEMENTED, [
      {
        variable: 'APP_RUNTIME_MODE',
        rule: 'cloud runtime is not implemented or approved; only local mode may run',
      },
    ]);
  }

  const nodeEnvRaw = text(raw, 'NODE_ENV') ?? 'development';
  if (!NODE_ENVIRONMENTS.includes(nodeEnvRaw)) {
    record('NODE_ENV', "must be 'development', 'test' or 'production'");
  }
  const nodeEnv = (NODE_ENVIRONMENTS.includes(nodeEnvRaw) ? nodeEnvRaw : 'development') as NodeEnvironment;

  const logLevelRaw = text(raw, 'LOG_LEVEL') ?? 'info';
  if (!LOG_LEVELS.includes(logLevelRaw)) {
    record('LOG_LEVEL', "must be 'error', 'warn', 'info' or 'debug'");
  }
  const logLevel = (LOG_LEVELS.includes(logLevelRaw) ? logLevelRaw : 'info') as LogLevel;

  let port = 3000;
  const portRaw = text(raw, 'PORT');
  if (portRaw !== undefined) {
    if (!/^\d{1,5}$/.test(portRaw) || Number(portRaw) < 1 || Number(portRaw) > 65535) {
      record('PORT', 'must be an integer between 1 and 65535');
    } else {
      port = Number(portRaw);
    }
  }

  const host = text(raw, 'HOST') ?? '0.0.0.0';
  if (!/^[A-Za-z0-9._:-]+$/.test(host)) {
    record('HOST', 'must be a valid bind address (IP address or hostname)');
  }

  const trustedProxyIp = text(raw, 'TRUSTED_PROXY_IP') ?? null;
  if (trustedProxyIp && (!isIPv4(trustedProxyIp) || !isApprovedLocalDatabaseHost(trustedProxyIp))) {
    record('TRUSTED_PROXY_IP', 'must be a single loopback or private IPv4 literal');
  }

  const timeZone = text(raw, 'TZ') ?? TIME_ZONE;
  if (timeZone !== TIME_ZONE) {
    record('TZ', `must be ${TIME_ZONE}`);
  }

  let enableCloudSim = false;
  const cloudSimRaw = text(raw, 'ENABLE_CLOUD_SIM');
  if (cloudSimRaw !== undefined) {
    const parsed = toBoolean(cloudSimRaw);
    if (parsed === null) {
      record('ENABLE_CLOUD_SIM', "must be 'true' or 'false'");
    } else if (parsed) {
      record(
        'ENABLE_CLOUD_SIM',
        'must be false; cloud synchronization is not implemented until Phase 01F',
      );
    }
  }

  let enableSwagger = nodeEnv !== 'production';
  const swaggerRaw = text(raw, 'ENABLE_SWAGGER');
  if (swaggerRaw !== undefined) {
    const parsed = toBoolean(swaggerRaw);
    if (parsed === null) {
      record('ENABLE_SWAGGER', "must be 'true' or 'false'");
    } else {
      enableSwagger = parsed;
    }
  }

  const corsOrigins: string[] = [];
  const corsRaw = text(raw, 'CORS_ORIGINS') ?? text(raw, 'CORS_ORIGIN');
  if (corsRaw === undefined) {
    if (nodeEnv !== 'production') {
      corsOrigins.push(...DEFAULT_LOCAL_CORS_ORIGINS);
    }
  } else {
    const entries = corsRaw
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry !== '');
    if (entries.length === 0) {
      if (nodeEnv !== 'production') {
        corsOrigins.push(...DEFAULT_LOCAL_CORS_ORIGINS);
      }
    } else {
      for (const entry of entries) {
        const origin = normaliseOrigin(entry);
        if (origin === null) {
          record(
            'CORS_ORIGINS',
            'each entry must be an absolute http(s) origin (scheme://host[:port]) without path, query or fragment',
          );
        } else if (!corsOrigins.includes(origin)) {
          corsOrigins.push(origin);
        }
      }
    }
  }

  const databaseUrlRaw = text(raw, 'DATABASE_URL');
  let databaseUrl = '';
  if (databaseUrlRaw === undefined) {
    record('DATABASE_URL', 'is required');
  } else {
    const url = validateDatabaseTarget(databaseUrlRaw, 'DATABASE_URL', record);
    if (url !== null) {
      databaseUrl = databaseUrlRaw;
    }
  }

  const shadowRaw = text(raw, 'SHADOW_DATABASE_URL');
  let shadowDatabaseUrl: string | null = null;
  if (shadowRaw !== undefined) {
    const shadowUrl = validateDatabaseTarget(shadowRaw, 'SHADOW_DATABASE_URL', record);
    if (shadowUrl !== null) {
      shadowDatabaseUrl = shadowRaw;
      const primaryUrl = databaseUrlRaw === undefined ? null : parseConnectionUrl(databaseUrlRaw);
      if (primaryUrl !== null && connectionIdentity(primaryUrl) === connectionIdentity(shadowUrl)) {
        record('SHADOW_DATABASE_URL', 'must point at a different database than DATABASE_URL');
      }
    }
  }

  const geminiApiKey = text(raw, 'GEMINI_API_KEY') ?? null;

  if (issues.length > 0) {
    throw new EnvValidationError(ENV_VALIDATION_FAILED, issues);
  }

  return {
    nodeEnv,
    runtimeMode,
    port,
    host,
    trustedProxyIp,
    timeZone,
    databaseUrl,
    shadowDatabaseUrl,
    enableCloudSim,
    enableSwagger,
    logLevel,
    corsOrigins,
    geminiApiKey,
  };
}
