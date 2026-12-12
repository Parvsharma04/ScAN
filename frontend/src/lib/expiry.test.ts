import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateInDays, expiryLabel, getExpiryStatus } from './expiry.ts';

const today = new Date(2025, 0, 10, 18, 30);
const day = (d: number): Date => new Date(2025, 0, d, 8, 0);

test('getExpiryStatus uses calendar days', () => {
  assert.equal(getExpiryStatus(null, today), 'unknown');
  assert.equal(getExpiryStatus(new Date('nope'), today), 'unknown');
  assert.equal(getExpiryStatus(day(9), today), 'expired');
  assert.equal(getExpiryStatus(day(10), today), 'urgent');
  assert.equal(getExpiryStatus(day(12), today), 'urgent');
  assert.equal(getExpiryStatus(day(13), today), 'soon');
  assert.equal(getExpiryStatus(day(17), today), 'soon');
  assert.equal(getExpiryStatus(day(18), today), 'fresh');
});

test('expiryLabel uses plain words', () => {
  assert.equal(expiryLabel(day(10), today), 'Use today');
  assert.equal(expiryLabel(day(11), today), '1 day left');
  assert.equal(expiryLabel(day(9), today), 'Expired yesterday');
  assert.equal(expiryLabel(null, today), 'No date');
});

test('dateInDays formats local dates', () => {
  assert.equal(dateInDays(0, today), '2025-01-10');
  assert.equal(dateInDays(25, today), '2025-02-04');
});
