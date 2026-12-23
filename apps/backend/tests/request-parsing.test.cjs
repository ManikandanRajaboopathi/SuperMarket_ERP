// Run after build:backend. Import the real HTTP setup without AppModule/ConfigModule.
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { configureHttp } = require('../dist/main');
const { ProductsController } = require('../dist/products/products.controller');
const { HealthController } = require('../dist/health/health.controller');
const { ReadinessService } = require('../dist/health/readiness.service');
const { AllExceptionsFilter } = require('../dist/common/filters/all-exceptions.filter');

class Fixture {}
Module({
  controllers: [ProductsController, HealthController],
  providers: [{ provide: ReadinessService, useValue: {} }],
})(Fixture);

const path = '/api/v1/products/ai-detect';
const origin = 'http://localhost:5173';
const json = 'application/json';
const form = 'application/x-www-form-urlencoded';
const payload = JSON.stringify({ imageBase64: 'sample' });
const calls = { jsonParser: 0, urlencodedParser: 0, controller: 0 };
let app, port, parsed;

before(async () => {
  app = await NestFactory.create(Fixture, { logger: false });
  configureHttp(app, { trustedProxyIp: null, corsOrigins: [origin], enableSwagger: false }, {
    logRecord() {}, warn() {}, error() {},
  });
  // Keep the real route metadata and validation, but never execute an external AI call.
  const controller = app.get(ProductsController);
  const original = controller.detectProduct;
  controller.detectProduct = (dto) => {
    calls.controller++;
    return { imageBase64: dto.imageBase64 };
  };
  for (const key of Reflect.getMetadataKeys(original)) {
    Reflect.defineMetadata(key, Reflect.getMetadata(key, original), controller.detectProduct);
  }
  await app.init();
  // Observe actual Nest-registered Express 4 parsers, not just the final response.
  const stack = app.getHttpAdapter().getInstance()._router.stack;
  for (const name of ['jsonParser', 'urlencodedParser']) {
    const layers = stack.filter(layer => layer.name === name);
    assert.equal(layers.length, 1);
    const parse = layers[0].handle;
    layers[0].handle = (req, res, next) => {
      calls[name]++;
      parse(req, res, error => {
        parsed = { body: req.body, query: req.query, error };
        next(error);
      });
    };
  }
  await app.listen(0, '127.0.0.1');
  port = app.getHttpServer().address().port;
});
after(() => app?.close());

function send({ body = payload, type = json, headers = [], url = path, method = 'POST' } = {}) {
  return new Promise((resolve, reject) => {
    // Raw pairs preserve duplicate field lines and casing over the wire.
    const req = http.request({ host: '127.0.0.1', port, path: url, method, headers: [
      'Host', 'localhost', 'Content-Type', type, 'Content-Length', String(Buffer.byteLength(body)),
      'X-Request-Id', 'parser-test-01', 'Origin', origin, ...headers,
    ] }, async res => {
      try {
        let data = '';
        for await (const chunk of res) data += chunk;
        resolve({ status: res.statusCode, headers: res.headers, data: data && JSON.parse(data) });
      } catch (error) { reject(error); }
    });
    req.on('error', reject);
    req.end(body);
  });
}

test('plain JSON, response encoding negotiation and a single identity token', async () => {
  for (const headers of [[], ['Accept-Encoding', 'gzip, br'], ['cOnTeNt-EnCoDiNg', ' \tIdEnTiTy  ']]) {
    const result = await send({ headers });
    assert.equal(result.status, 201);
    assert.deepEqual(result.data, JSON.parse(payload));
  }
  assert.ok(calls.jsonParser && calls.urlencodedParser && calls.controller);
});

test('extended form, repeated fields and nested query parameters', async () => {
  const result = await send({ type: form, body: 'imageBase64=a%2Bb', url: path + '?a[b]=c&x=1&x=2' });
  assert.equal(result.status, 201);
  assert.deepEqual(result.data, { imageBase64: 'a+b' });
  assert.deepEqual(parsed.query, { a: { b: 'c' }, x: ['1', '2'] });
  const invalid = await send({ type: form, body: 'imageBase64[]=a&imageBase64[]=b&extra[n]=c' });
  assert.deepEqual(parsed.body, { imageBase64: ['a', 'b'], extra: { n: 'c' } });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.data.code, 'VALIDATION_FAILED');
});

test('malformed JSON and invalid DTOs never reach the controller', async () => {
  const count = calls.controller;
  for (const body of ['{', '{"imageBase64":42}', '{"imageBase64":"a","other":1}']) {
    const result = await send({ body });
    assert.equal(result.status, 400);
    assert.equal(result.data.code, body === '{' ? 'BAD_REQUEST' : 'VALIDATION_FAILED');
  }
  assert.equal(calls.controller, count);
});

test('both default parser limits accept 100 KiB and reject one byte more as HTTP 413 before routing', async () => {
  for (const type of [json, form]) {
    const base = type === json ? payload : 'imageBase64=sample';
    const body = base.replace('sample', 'a'.repeat(102400 - base.length + 6));
    assert.equal((await send({ body, type })).status, 201);
    const count = calls.controller;
    const result = await send({ type, body: body + ' ' });
    assert.equal(parsed.error.type, 'entity.too.large');
    assert.equal(parsed.error.status, 413);
    assert.equal(calls.controller, count);
    assert.equal(result.status, 413);
    assert.deepEqual(result.data, {
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request body exceeds the permitted size',
      requestId: 'parser-test-01',
    });
    assert.equal(result.headers['x-request-id'], 'parser-test-01');
    assert.equal(result.headers['access-control-allow-origin'], origin);
    assert.equal(result.headers['x-content-type-options'], 'nosniff');
    assert.ok(result.headers['content-security-policy']);
    assert.equal(result.data.stack, undefined);
    assert.ok(!JSON.stringify(result.data).includes(parsed.error.message));
  }
  assert.equal((await send({ method: 'GET', url: '/api/health/live', body: '' })).status, 200);
});

test('unknown internal exceptions stay sanitized HTTP 500; a bare 413 status is not trusted', () => {
  const filter = new AllExceptionsFilter({ error() {} });
  const response = {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  const request = { requestId: 'filter-test-99' };
  const host = { switchToHttp: () => ({ getResponse: () => response, getRequest: () => request }) };

  filter.catch(Object.assign(new Error('secret internal detail'), { stack: 'STACK-MARKER' }), host);
  assert.equal(response.statusCode, 500);
  assert.equal(response.body.code, 'INTERNAL_ERROR');
  assert.equal(response.body.message, 'Internal server error');
  assert.equal(response.body.requestId, 'filter-test-99');
  assert.equal(response.body.stack, undefined);
  assert.ok(!JSON.stringify(response.body).includes('secret internal detail'));
  assert.ok(!JSON.stringify(response.body).includes('STACK-MARKER'));

  // A spoofed/odd exception carrying only a numeric 413 status must not become a 413.
  filter.catch(Object.assign(new Error('spoofed status'), { status: 413, statusCode: 413 }), host);
  assert.equal(response.statusCode, 500);
  assert.equal(response.body.code, 'INTERNAL_ERROR');

  // The genuine parser error shape maps to the structured 413 contract.
  filter.catch(Object.assign(new Error('request entity too large'), {
    type: 'entity.too.large', status: 413, statusCode: 413, expose: true,
  }), host);
  assert.equal(response.statusCode, 413);
  assert.deepEqual(response.body, {
    statusCode: 413,
    code: 'PAYLOAD_TOO_LARGE',
    message: 'Request body exceeds the permitted size',
    requestId: 'filter-test-99',
  });
});

test('unsupported, empty, combined and repeated encodings skip both parsers and controller', async () => {
  const before = { ...calls };
  for (const type of [json, form]) {
    for (const fields of [['gzip'], ['deflate'], ['br'], ['unknown'], [''], [' \tGZiP '],
      ['identity, identity'], [' IdEnTiTy ,\tBr '], ['identity', 'identity'], ['identity', ' GZIP '],
      ['br', 'IDENTITY'], ['', 'identity']]) {
      const headers = fields.flatMap((v, i) => [i ? 'cOnTeNt-EnCoDiNg' : 'Content-Encoding', v]);
      const result = await send({ type, headers, body: type === json ? payload : 'imageBase64=a' });
      assert.deepEqual(calls, before);
      assert.equal(result.status, 415, JSON.stringify({ fields, result }));
      assert.equal(result.data.statusCode, 415);
      assert.equal(result.data.code, 'UNSUPPORTED_CONTENT_ENCODING');
      assert.equal(result.data.requestId, 'parser-test-01');
      assert.equal(result.headers['x-request-id'], result.data.requestId);
      assert.equal(result.headers['access-control-allow-origin'], origin);
      assert.equal(result.headers['x-content-type-options'], 'nosniff');
      assert.ok(result.headers['content-security-policy']);
      assert.equal(result.data.stack, undefined);
    }
  }
  assert.equal((await send({ method: 'GET', url: '/api/health/live', body: '' })).status, 200);
});

test('CORS preflight and default-deny forwarded HTTPS trust', async () => {
  const result = await send({ method: 'OPTIONS', body: '', headers: [
    'Access-Control-Request-Method', 'POST', 'X-Forwarded-Proto', 'https',
  ] });
  assert.equal(result.status, 204);
  assert.equal(result.headers['access-control-allow-origin'], origin);
  assert.equal(result.headers['strict-transport-security'], undefined);
  assert.doesNotMatch(result.headers['content-security-policy'], /upgrade-insecure-requests/);
});
