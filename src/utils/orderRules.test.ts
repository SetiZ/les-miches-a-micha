import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays,
  earliestOrderDate,
  isoDate,
  isValidDate,
  leadTimeDays,
  orderLoad,
} from './orderRules.ts';

const line = (count: number, poids?: number) => ({ count, poids });

test('small carts keep the next-day rule', () => {
  assert.equal(leadTimeDays(orderLoad([line(19)])), 1);
  assert.equal(leadTimeDays(orderLoad([])), 1);
});

test('item count pushes the lead time', () => {
  assert.equal(leadTimeDays(orderLoad([line(20)])), 2);
  assert.equal(leadTimeDays(orderLoad([line(39)])), 2);
  assert.equal(leadTimeDays(orderLoad([line(40)])), 3);
});

test('weight only counts when every line has one', () => {
  const complete = orderLoad([line(2, 3000), line(1, 2000)]);
  assert.equal(complete.weightComplete, true);
  assert.equal(complete.weightGrams, 8000);
  assert.equal(leadTimeDays(complete), 2);

  const incomplete = orderLoad([line(2, 3000), line(1)]);
  assert.equal(incomplete.weightComplete, false);
  assert.equal(incomplete.weightGrams, 0);
  assert.equal(leadTimeDays(incomplete), 1);
});

test('heavy carts need the longest lead time', () => {
  assert.equal(leadTimeDays(orderLoad([line(2, 8000)])), 3);
});

test('isoDate uses the bakery timezone, not the runner one', () => {
  const lateInUtc = new Date('2026-12-06T23:30:00Z');
  assert.equal(isoDate(lateInUtc, 'Europe/Paris'), '2026-12-07');
  assert.equal(isoDate(lateInUtc, 'UTC'), '2026-12-06');
});

test('addDays crosses month and leap-year boundaries', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 3), '2027-01-03');
});

test('isValidDate rejects impossible or rolled-over dates', () => {
  assert.equal(isValidDate('2026-12-20'), true);
  assert.equal(isValidDate('2028-02-29'), true);
  for (const bad of [
    '2026-02-31',
    '2026-04-31',
    '2026-02-29',
    '2026-13-01',
    '2026-1-2',
    '12/20/2026',
    'abc',
  ]) {
    assert.equal(isValidDate(bad), false, bad);
  }
});

test('earliestOrderDate applies the lead time to the Paris date', () => {
  const now = new Date('2026-12-06T12:00:00Z');
  assert.equal(earliestOrderDate(orderLoad([line(5)]), now), '2026-12-07');
  assert.equal(earliestOrderDate(orderLoad([line(25)]), now), '2026-12-08');
  assert.equal(earliestOrderDate(orderLoad([line(60)]), now), '2026-12-09');
});
