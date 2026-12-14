import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  signOrder,
  TOKEN_TTL_SECONDS,
  type UnsignedOrder,
  verifyOrder,
} from './orderToken.ts';

const SECRET = 'test-secret';

const order: UnsignedOrder = {
  id: '4c9f0e6a-1b2c-4d5e-8f90-123456789abc',
  name: 'Marie Dupont',
  email: 'marie@example.com',
  date: '2026-12-20',
  slot: 'matin',
  mode: 'pickup',
  total: 12.5,
  items: [{ id: 101, name: 'Baguette', price: 1.25, count: 10 }],
};

test('a signed order verifies back to the same data', () => {
  const token = signOrder(order, SECRET);
  const verified = verifyOrder(token, SECRET);
  assert.ok(verified);
  assert.equal(verified.id, order.id);
  assert.equal(verified.email, order.email);
  assert.deepEqual(verified.items, order.items);
  assert.ok(verified.exp > Math.floor(Date.now() / 1000));
});

test('the token is one URL-safe segment', () => {
  const token = signOrder(order, SECRET);
  assert.doesNotMatch(token, /[/+=]/);
  assert.equal(token.split('.').length, 2);
});

test('tampering with the payload is rejected', () => {
  const token = signOrder(order, SECRET);
  const [data, signature] = token.split('.');
  const forged = Buffer.from(
    JSON.stringify({ ...order, v: 1, total: 0, exp: 9999999999 }),
  ).toString('base64url');
  assert.equal(verifyOrder(`${forged}.${signature}`, SECRET), null);
  assert.equal(verifyOrder(`${data}x.${signature}`, SECRET), null);
});

test('a different secret is rejected', () => {
  assert.equal(verifyOrder(signOrder(order, SECRET), 'other-secret'), null);
});

test('expired tokens are rejected', () => {
  const signedAt = Date.now();
  const token = signOrder(order, SECRET, signedAt);
  assert.ok(verifyOrder(token, SECRET, signedAt));
  assert.equal(
    verifyOrder(token, SECRET, signedAt + (TOKEN_TTL_SECONDS + 1) * 1000),
    null,
  );
});

test('malformed tokens are rejected without throwing', () => {
  for (const bad of ['', 'abc', 'a.b', '..', 'x.%%%']) {
    assert.equal(verifyOrder(bad, SECRET), null);
  }
});
