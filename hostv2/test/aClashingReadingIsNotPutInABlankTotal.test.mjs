// Reviewers 12/13/2026: a reading whose lines disagree with its total must not be pre-filled into a blank Total; the saved card marks a kept photo.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readingFrom, applyReceiptRead, holdClashingTotal } from '../../src/lib/receiptPhoto.js';

const here = dirname(fileURLToPath(import.meta.url));
const shell = readFileSync(join(here, '..', 'src/HostShellV2.jsx'), 'utf8');

const body = (lines, total) => ({ ok: true, receipt: { store: 'Made-up Market', total, subtotal: null, tax: null, lines_truncated: false, checks_out: false, lines } });
const CLASH = readingFrom(body([{ name: 'Wings', qty: 2, amount: 30 }, { name: 'Chips', qty: null, amount: 22.1 }], 55.4));
const fineBody = body([{ name: 'Wings', qty: 2, amount: 30 }, { name: 'Chips', qty: null, amount: 25.4 }], 55.4); fineBody.receipt.checks_out = true;
const FINE = readingFrom(fineBody);

describe('holdClashingTotal', () => {
  it('leaves a blank total blank when the photo’s lines disagree with its total, and keeps the store fill', () => {
    const draft = { total: '' };
    const p = holdClashingTotal(draft, applyReceiptRead({ ...draft }, CLASH).patch, CLASH);
    expect('total' in p).toBe(false);
    expect(p.store).toBe('Made-up Market');
    expect(p.read.total).toBe(55.4);                       // still shown, as the photo's
    expect(p.read.justFilled).not.toContain('total');
    expect(p.read.filled.total).toBe(null);
  });
  it('fills a blank total as before when the figures agree', () => {
    const draft = { total: '' };
    const applied = applyReceiptRead({ ...draft }, FINE).patch;
    expect(holdClashingTotal(draft, applied, FINE)).toBe(applied);
    expect(applied.total).toBe('55.40');
  });
  it('never touches a total she typed', () => {
    const draft = { total: '60' };
    const applied = applyReceiptRead({ ...draft }, CLASH).patch;
    expect('total' in applied).toBe(false);
    expect(holdClashingTotal(draft, applied, CLASH)).toBe(applied);
  });
});

describe('the saved receipt card', () => {
  it('marks a kept photo in the depth look, only for a receipt that has one', () => {
    expect(shell).toMatch(/neuOn\(window\.location\.search\) && rec\.photo \? <ReceiptCardPhoto eventId=\{event\.id\} path=\{rec\.photo\} \/>/);
  });
});
