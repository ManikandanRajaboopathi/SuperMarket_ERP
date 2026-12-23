const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createValidationPipe } = require('../dist/common/validation.pipe');
const { AiDetectRequestDto } = require('../dist/products/dto/ai-detect.request');
const { ValidateNested, IsDefined } = require('class-validator');
const { Type } = require('class-transformer');

class Envelope {}
IsDefined()(Envelope.prototype, 'input');
ValidateNested()(Envelope.prototype, 'input');
Type(() => AiDetectRequestDto)(Envelope.prototype, 'input');

const pipe = createValidationPipe();
const validate = (value, metatype = AiDetectRequestDto) => pipe.transform(value, { type: 'body', metatype });
const rejects = (promise, pattern) => assert.rejects(promise, error => {
  assert.equal(error.getStatus(), 400);
  assert.match(error.getResponse().message.join(' '), pattern);
  return true;
});
const valid = { imageBase64: 'YWJj' };

test('valid input passes', async () => assert.equal((await validate(valid)).imageBase64, valid.imageBase64));
test('invalid type fails', () => rejects(validate({ imageBase64: 3 }), /imageBase64 must be a string/));
test('nested constraints run', () => rejects(validate({ input: {} }, Envelope), /input.imageBase64/));
test('plain objects become DTO instances recursively', async () => {
  const dto = await validate({ input: valid }, Envelope);
  assert.ok(dto instanceof Envelope);
  assert.ok(dto.input instanceof AiDetectRequestDto);
});
test('unknown properties fail at both levels', async () => {
  const extra = { ...valid, extra: true };
  await rejects(validate(extra), /extra should not exist/);
  await rejects(validate({ input: extra }, Envelope), /extra should not exist/);
});
