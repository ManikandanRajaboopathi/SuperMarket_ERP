const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ReadinessService, READINESS_TIMEOUT_MS, READINESS_RESULT_TTL_MS } = require('../dist/health/readiness.service');
const { HealthController } = require('../dist/health/health.controller');

function fixture(t, query) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const db = { $queryRaw: t.mock.fn(query) };
  const service = new ReadinessService(db);
  return { service, controller: new HealthController(service), calls: () => db.$queryRaw.mock.callCount() };
}

test('100 concurrent probes share one pending query; success expires at the TTL', async t => {
  const pending = Promise.withResolvers();
  const { controller, calls } = fixture(t, () => pending.promise);
  const requests = Array.from({ length: 100 }, () => controller.readinessProbe());
  assert.equal(calls(), 1);
  pending.resolve();
  for (const result of await Promise.all(requests)) assert.equal(result.status, 'ready');
  t.mock.timers.tick(READINESS_RESULT_TTL_MS - 1);
  await controller.readinessProbe();
  assert.equal(calls(), 1);
  t.mock.timers.tick(1);
  await controller.readinessProbe();
  assert.equal(calls(), 2);
});

test('timeout bounds callers but keeps outstanding work capped until it settles', async t => {
  const pending = Promise.withResolvers();
  const { service, controller, calls } = fixture(t, () => pending.promise);
  const waiting = service.check();
  const response = assert.rejects(controller.readinessProbe(), e => e.getStatus() === 503);
  assert.equal(controller.liveness().status, 'ok');
  t.mock.timers.tick(READINESS_TIMEOUT_MS);
  assert.deepEqual(await waiting, { ok: false, reason: 'timeout', latencyMs: 2000 });
  await response;
  for (let i = 0; i < 100; i++) {
    t.mock.timers.tick(READINESS_RESULT_TTL_MS);
    assert.equal((await service.check()).reason, 'timeout');
  }
  assert.equal(calls(), 1);
  pending.resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal((await service.check()).ok, true);
  assert.equal(calls(), 2);
});

test('failure is cached for one TTL, then recovery is detected', async t => {
  let up = false;
  const { service, controller, calls } = fixture(t, async () => {
    if (!up) throw new Error('offline');
  });
  assert.equal((await service.check()).reason, 'unreachable');
  up = true;
  t.mock.timers.tick(READINESS_RESULT_TTL_MS - 1);
  await assert.rejects(controller.readinessProbe(), e => e.getStatus() === 503);
  assert.equal(calls(), 1);
  t.mock.timers.tick(1);
  assert.equal((await controller.readinessProbe()).status, 'ready');
  assert.equal(calls(), 2);
});

test('legacy and live probes never query the database', t => {
  const { controller, calls } = fixture(t, () => { throw new Error('offline'); });
  assert.equal(controller.legacyHealth().status, 'ok');
  assert.equal(controller.liveness().status, 'ok');
  assert.equal(calls(), 0);
});
