// Owner, 12/26/2026: Next step's "3 late" counted two vendor promises and opened
// the checklist, which holds neither. A late row that is not a step or a call
// opens the Calendar, the one list that holds every late row.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { lateOpens } from '../src/neuMode.js';

const row = (kind) => ({ kind, date: '2026-12-01', done: false, overdue: true });

describe('where the late count opens', () => {
  it('a vendor promise or a money row late: the Calendar', () => {
    expect(lateOpens([row('vendor')], '2026-12-26')).toBe('calendar');
    expect(lateOpens([row('task'), row('money')], '2026-12-26')).toBe('calendar');
  });
  it('steps, or steps and calls: the checklist; calls alone: Calls to make', () => {
    expect(lateOpens([row('task'), row('call')], '2026-12-26')).toBe('tasks');
    expect(lateOpens([row('call')], '2026-12-26')).toBe('decisions');
    expect(lateOpens([], '2026-12-26')).toBe('tasks');
  });
});

describe('a promise marked done has one writer', () => {
  it('nothing in hostv2 or lib writes promiseEvidence but lib/vendorAccountability/derive', () => {
    const walk = (d) => readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      if (statSync(p).isDirectory()) return n === '__tests__' ? [] : walk(p);
      return /\.(js|jsx)$/.test(n) ? [p] : [];
    });
    const root = resolve(__dirname, '..', '..');
    const writers = [...walk(join(root, 'hostv2', 'src')), ...walk(join(root, 'src', 'lib'))]
      .filter((f) => /promiseEvidence\s*:/.test(readFileSync(f, 'utf8')))
      .map((f) => relative(root, f));
    expect(writers).toEqual(['src/lib/vendorAccountability/derive.js']);
  });
});
