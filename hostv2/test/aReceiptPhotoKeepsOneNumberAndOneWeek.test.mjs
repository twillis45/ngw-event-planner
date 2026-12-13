// Photo receipt boards RP3/RP5/RP8 (depth look): the retention number the copy states is the one the backend
// sweeps at, and a photo whose lines disagree with its own total is named, never silently picked.
import { readFileSync } from 'node:fs';
import { it as test, expect } from 'vitest';
import { RECEIPT_PHOTO_GRACE_HOURS, RECEIPT_PHOTO_GRACE_DAYS, graceSentence } from '../../src/lib/receiptRetention.js';
import { linesDisagree } from '../../src/lib/receiptPhoto.js';

const py = readFileSync(new URL('../../backend/app/routers/receipt_photos.py', import.meta.url), 'utf8');

test('the copy states the number the backend sweeps at', () => {
  const m = py.match(/^SWEEP_GRACE_HOURS\s*=\s*(\d+)/m);
  expect(m, 'SWEEP_GRACE_HOURS not found in receipt_photos.py').not.toBeNull();
  expect(RECEIPT_PHOTO_GRACE_HOURS).toBe(Number(m[1]));
  expect(RECEIPT_PHOTO_GRACE_DAYS * 24).toBe(RECEIPT_PHOTO_GRACE_HOURS);
  expect(graceSentence()).toContain(RECEIPT_PHOTO_GRACE_DAYS + ' days');
});

test('lines that do not add up to the total are named with both figures', () => {
  const r = { total: 162.4, lines: [{ name: 'A', amount: 62.48 }, { name: 'B', amount: 27.89 }, { name: 'C', amount: 34.6 }, { name: 'D', amount: 19.99 }, { name: 'E', amount: 7.44 }], checksOut: false, tax: null };
  expect(linesDisagree(r)).toEqual({ lines: 152.4, total: 162.4 });
});
test('no disagreement when the server says it checks out, when tax explains it, or when lines are cut off', () => {
  const lines = [{ name: 'A', amount: 10 }];
  expect(linesDisagree({ total: 12, lines, checksOut: true, tax: 2 })).toBeNull();
  expect(linesDisagree({ total: 12, lines, checksOut: null, tax: null })).toBeNull();
  expect(linesDisagree({ total: 12, lines, checksOut: false, tax: null, truncated: true })).toBeNull();
  expect(linesDisagree({ total: 10, lines, checksOut: false, tax: null })).toBeNull();
});
