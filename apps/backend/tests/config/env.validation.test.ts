/**
 * Phase 01B configuration validation tests.
 *
 * Runs on Node's built-in test runner with **zero dependencies** so that Phase 01D
 * keeps ownership of the jest/supertest infrastructure (ADR-021) and ADR-020 is not
 * stretched. Node 24 strips the TypeScript types at load time.
 *
 *   npm run test:config
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CLOUD_RUNTIME_NOT_IMPLEMENTED,
  ENV_VALIDATION_FAILED,
  EnvValidationError,
  isApprovedLocalDatabaseHost,
  validateEnv,
  type RawEnvironment,
} from '../../src/common/config/env.validation.ts';

const LOCAL_DB = 'postgres://yaazhi_dev_user@127.0.0.1:5432/yaazhi_dev';
const LOCAL_SHADOW_DB = 'postgres://yaazhi_dev_user@127.0.0.1:5432/yaazhi_shadow';

function base(overrides: RawEnvironment = {}): RawEnvironment {
  return { DATABASE_URL: LOCAL_DB, ...overrides };
}

function expectFailure(raw: RawEnvironment): EnvValidationError {
  try {
    validateEnv(raw);
  } catch (error) {
    assert.ok(
      error instanceof EnvValidationError,
      `expected EnvValidationError, got ${String(error)}`,
    );
    return error;
  }
  assert.fail('expected validateEnv to throw');
}

describe('approved local/LAN database hosts', () => {
  it('accepts loopback and RFC1918 IP literals plus localhost', () => {
    for (const host of [
      'localhost',
      '127.0.0.1',
      '127.5.4.3',
      '::1',
      '[::1]',
      '::ffff:127.0.0.1',
      '10.0.0.5',
      '10.255.255.255',
      '172.16.0.9',
      '172.31.255.1',
      '192.168.1.50',
    ]) {
      assert.equal(isApprovedLocalDatabaseHost(host), true, `expected ${host} to be approved`);
    }
  });

  it('rejects public, cloud and ambiguous hosts', () => {
    for (const host of [
      'neon.tech',
      'ep-abc123.ap-southeast-1.aws.neon.tech',
      'db.example.com',
      '203.0.113.10',
      '172.32.0.1',
      '172.15.0.1',
      '192.169.0.1',
      '11.0.0.1',
      '0.0.0.0',
      'localhost.',
      '0x7f000001',
      '[::ffff:203.0.113.10]',
      '127.0.0.1.evil.example.com',
    ]) {
      assert.equal(isApprovedLocalDatabaseHost(host), false, `expected ${host} to be rejected`);
    }
  });
});

describe('runtime mode isolation', () => {
  it('defaults to local mode', () => {
    const config = validateEnv(base());
    assert.equal(config.runtimeMode, 'local');
    assert.equal(config.nodeEnv, 'development');
    assert.equal(config.port, 3000);
    assert.equal(config.host, '0.0.0.0');
    assert.equal(config.enableCloudSim, false);
    assert.equal(config.timeZone, 'Asia/Kolkata');
  });

  it('fails closed when cloud mode is requested', () => {
    const error = expectFailure(base({ APP_RUNTIME_MODE: 'cloud' }));
    assert.equal(error.code, CLOUD_RUNTIME_NOT_IMPLEMENTED);
    assert.equal(error.issues.length, 1);
    assert.equal(error.issues[0].variable, 'APP_RUNTIME_MODE');
  });

  it('rejects an unknown runtime mode', () => {
    const error = expectFailure(base({ APP_RUNTIME_MODE: 'hybrid' }));
    assert.equal(error.code, ENV_VALIDATION_FAILED);
    assert.equal(error.issues[0].variable, 'APP_RUNTIME_MODE');
  });

  it('never reads CLOUD_DATABASE_URL in local mode', () => {
    let accessed = false;
    const trapped: RawEnvironment = new Proxy(base(), {
      get(target, property, receiver) {
        if (property === 'CLOUD_DATABASE_URL') {
          accessed = true;
          return 'postgres://neondb_owner:super-secret@ep-abc.neon.tech/neondb?sslmode=require';
        }
        return Reflect.get(target, property, receiver);
      },
    });

    const config = validateEnv(trapped);
    assert.equal(accessed, false, 'CLOUD_DATABASE_URL must not be touched by the local runtime');
    assert.equal(config.databaseUrl, LOCAL_DB);
    assert.ok(!('cloudDatabaseUrl' in config));
  });

  it('rejects a cloud DATABASE_URL in local mode, in production too', () => {
    for (const nodeEnv of ['development', 'production']) {
      const error = expectFailure(
        base({
          NODE_ENV: nodeEnv,
          DATABASE_URL:
            'postgres://neondb_owner:super-secret@ep-abc123.ap-southeast-1.aws.neon.tech/neondb?sslmode=require',
        }),
      );
      assert.equal(error.code, ENV_VALIDATION_FAILED);
      assert.ok(error.issues.some((issue) => issue.variable === 'DATABASE_URL'));
      // The failure must never echo the host, user or password.
      assert.equal(error.message.includes('super-secret'), false);
      assert.equal(error.message.includes('neondb_owner'), false);
      assert.equal(error.message.includes('ap-southeast-1'), false);
    }
  });
});

describe('database URL validation', () => {
  it('rejects a missing DATABASE_URL', () => {
    const error = expectFailure({});
    assert.ok(error.issues.some((issue) => issue.variable === 'DATABASE_URL'));
  });

  it('rejects a malformed DATABASE_URL', () => {
    const error = expectFailure(base({ DATABASE_URL: 'not a url' }));
    assert.ok(error.issues.some((issue) => issue.variable === 'DATABASE_URL'));
  });

  it('rejects a non-postgres scheme', () => {
    const error = expectFailure(base({ DATABASE_URL: 'mysql://root@127.0.0.1:3306/db' }));
    assert.ok(error.issues.some((issue) => issue.variable === 'DATABASE_URL'));
  });

  it('rejects connection options that can bypass the validated host', () => {
    for (const url of [
      'postgres://user@127.0.0.1:5432/db?host=evil.example.com',
      'postgres://user@127.0.0.1:5432/db?HOST=evil.example.com',
      'postgres://user@127.0.0.1:5432/db?hostaddr=203.0.113.10',
    ]) {
      const error = expectFailure(base({ DATABASE_URL: url }));
      assert.ok(
        error.issues.some((issue) => issue.rule.includes('host or hostaddr')),
        `expected host override rejection for ${url}`,
      );
    }
  });

  it('validates SHADOW_DATABASE_URL independently', () => {
    const error = expectFailure(
      base({ SHADOW_DATABASE_URL: 'postgres://user@evil.example.com:5432/yaazhi_shadow' }),
    );
    assert.ok(error.issues.some((issue) => issue.variable === 'SHADOW_DATABASE_URL'));
  });

  it('rejects a shadow database identical to the primary', () => {
    const error = expectFailure(base({ SHADOW_DATABASE_URL: LOCAL_DB }));
    assert.ok(
      error.issues.some((issue) => issue.rule.includes('different database')),
      'expected a distinct-shadow-database rule',
    );
  });

  it('accepts a distinct local shadow database', () => {
    const config = validateEnv(base({ SHADOW_DATABASE_URL: LOCAL_SHADOW_DB }));
    assert.equal(config.shadowDatabaseUrl, LOCAL_SHADOW_DB);
  });
});

describe('environment rules', () => {
  it('trusts no proxy by default and only accepts a single private or loopback IPv4 peer', () => {
    assert.equal(validateEnv(base()).trustedProxyIp, null);
    for (const ip of ['127.0.0.1', '10.20.0.4']) {
      assert.equal(validateEnv(base({ TRUSTED_PROXY_IP: ip })).trustedProxyIp, ip);
    }
    for (const ip of ['*', 'true', '1', 'localhost', '10.0.0.0/8', '10.0.0.1,10.0.0.2', '203.0.113.1']) {
      assert.equal(expectFailure(base({ TRUSTED_PROXY_IP: ip })).issues[0].variable, 'TRUSTED_PROXY_IP');
    }
  });

  it('rejects a wrong timezone', () => {
    const error = expectFailure(base({ TZ: 'UTC' }));
    assert.ok(error.issues.some((issue) => issue.variable === 'TZ'));
  });

  it('rejects ENABLE_CLOUD_SIM=true', () => {
    const error = expectFailure(base({ ENABLE_CLOUD_SIM: 'true' }));
    assert.ok(error.issues.some((issue) => issue.variable === 'ENABLE_CLOUD_SIM'));
  });

  it('rejects an out-of-range PORT', () => {
    for (const port of ['0', '70000', 'abc', '3000.5', '-1']) {
      const error = expectFailure(base({ PORT: port }));
      assert.ok(error.issues.some((issue) => issue.variable === 'PORT'), `port ${port}`);
    }
  });

  it('rejects unknown NODE_ENV and LOG_LEVEL values', () => {
    assert.ok(
      expectFailure(base({ NODE_ENV: 'staging' })).issues.some(
        (issue) => issue.variable === 'NODE_ENV',
      ),
    );
    assert.ok(
      expectFailure(base({ LOG_LEVEL: 'trace' })).issues.some(
        (issue) => issue.variable === 'LOG_LEVEL',
      ),
    );
  });

  it('defaults Swagger on outside production and off in production', () => {
    assert.equal(validateEnv(base()).enableSwagger, true);
    assert.equal(validateEnv(base({ NODE_ENV: 'production' })).enableSwagger, false);
    assert.equal(validateEnv(base({ NODE_ENV: 'production', ENABLE_SWAGGER: 'true' })).enableSwagger, true);
  });

  it('builds a CORS allowlist and validates every entry', () => {
    const dev = validateEnv(base());
    assert.deepEqual([...dev.corsOrigins], ['http://localhost:5173', 'http://127.0.0.1:5173']);

    const production = validateEnv(base({ NODE_ENV: 'production' }));
    assert.deepEqual([...production.corsOrigins], []);

    const explicit = validateEnv(
      base({ CORS_ORIGINS: 'https://manikandanrajaboopathi.github.io, http://localhost:5173' }),
    );
    assert.deepEqual([...explicit.corsOrigins], [
      'https://manikandanrajaboopathi.github.io',
      'http://localhost:5173',
    ]);

    const invalid = expectFailure(base({ CORS_ORIGINS: 'https://example.com/path' }));
    assert.ok(invalid.issues.some((issue) => issue.variable === 'CORS_ORIGINS'));
  });

  it('reports every broken variable in a single failure', () => {
    const error = expectFailure({
      NODE_ENV: 'staging',
      TZ: 'UTC',
      ENABLE_CLOUD_SIM: 'yes',
      PORT: 'nope',
      LOG_LEVEL: 'trace',
    });
    const variables = error.issues.map((issue) => issue.variable);
    for (const expected of ['NODE_ENV', 'TZ', 'ENABLE_CLOUD_SIM', 'PORT', 'LOG_LEVEL', 'DATABASE_URL']) {
      assert.ok(variables.includes(expected), `expected an issue for ${expected}`);
    }
  });
});

describe('secret protection', () => {
  it('never places a credential in an issue, a rule or the message', () => {
    const password = 'Sup3rS3cretPass!';
    const user = 'store_owner';
    const host = '203.0.113.10';
    const error = expectFailure(
      base({ DATABASE_URL: `postgres://${user}:${password}@${host}:5432/yaazhi_prod` }),
    );

    for (const issue of error.issues) {
      assert.deepEqual(Object.keys(issue).sort(), ['rule', 'variable']);
      for (const secret of [password, user, host, 'yaazhi_prod']) {
        assert.equal(issue.rule.includes(secret), false, `rule leaked ${secret}`);
        assert.equal(issue.variable.includes(secret), false, `variable leaked ${secret}`);
      }
    }
    for (const secret of [password, user, host, 'yaazhi_prod']) {
      assert.equal(error.message.includes(secret), false, `message leaked ${secret}`);
      assert.equal(String(error.stack).includes(secret), false, `stack leaked ${secret}`);
    }
  });
});
