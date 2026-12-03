import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, toPayload, EMPTY_FORM } from '../src/validation.js';
import { submitEnquiry } from '../src/api.js';

const cats = ['Website Development', 'Consulting'];
const ok = { name: 'A B', email: 'a@b.co', phone: '', company: '', service: 'Consulting', message: 'hi' };

test('valid form has no errors', () => assert.deepEqual(validate(ok, cats), {}));
test('empty form flags required fields', () => {
  const e = validate(EMPTY_FORM, cats);
  assert.deepEqual(Object.keys(e).sort(), ['email', 'message', 'name', 'service']);
});
test('bad email', () => assert.ok(validate({ ...ok, email: 'nope' }, cats).email));
test('bad phone only when provided', () => {
  assert.ok(validate({ ...ok, phone: 'abc' }, cats).phone);
  assert.equal(validate({ ...ok, phone: '+919876543210' }, cats).phone, undefined);
});
test('unsupported service', () => assert.ok(validate({ ...ok, service: 'Nope' }, cats).service));
test('whitespace-only name rejected', () => assert.ok(validate({ ...ok, name: '   ' }, cats).name));
test('payload trims and sets source', () => {
  const p = toPayload({ ...ok, name: '  X  ' });
  assert.equal(p.name, 'X');
  assert.equal(p.source, 'Website');
});

const mock = (status, body) => async () => ({ status, json: async () => body });
test('201 maps to success', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: mock(201, { success: true, lead_id: 'SF-1' }) });
  assert.deepEqual(r, { status: 'success', leadId: 'SF-1' });
});
test('200 duplicate maps to duplicate', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: mock(200, { success: true, duplicate: true, lead_id: 'SF-1' }) });
  assert.equal(r.status, 'duplicate');
});
test('400 maps to invalid', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: mock(400, { success: false, errors: ['e1'] }) });
  assert.deepEqual(r, { status: 'invalid', errors: ['e1'] });
});
test('500 maps to error', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: mock(500, { message: 'Error in workflow' }) });
  assert.equal(r.status, 'error');
});
test('429 maps to rate limit message', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: mock(429, { success: false, errors: ['Too many requests'] }) });
  assert.equal(r.status, 'error');
  assert.match(r.message, /Too many requests/);
});
test('network failure maps to error', async () => {
  const r = await submitEnquiry({}, { url: 'x', fetchImpl: async () => { throw new TypeError('fail'); } });
  assert.equal(r.status, 'error');
});
test('timeout maps to error', async () => {
  const slow = (_u, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(Object.assign(new Error('a'), { name: 'AbortError' }))));
  const r = await submitEnquiry({}, { url: 'x', timeoutMs: 20, fetchImpl: slow });
  assert.match(r.message, /too long/);
});
