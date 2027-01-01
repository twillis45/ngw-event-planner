// W15 (audit batch 9): settled, now and later add up to the total, everywhere Calls is counted, and no "0 of 3 done"
// (a count of the three headings) sits beside it. Words approved: CHECKS-batch9.md W15.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { callsCountLine } from '../../src/lib/partPaths';
import { partPathFor } from '../src/partPathFor.js';

const read = (f) => fs.readFileSync(path.join(import.meta.dirname, '../src', f), 'utf8');
const row = (id) => ({ id });
const board = { open: [row('a')], deferred: ['b', 'c', 'd', 'e', 'f'].map(row), locked: ['g', 'h', 'i'].map(row) };

describe('the calls count', () => {
  it('says settled of total, then now and later', () => {
    expect(callsCountLine({ locked: 3, open: 1, deferred: 5, total: 9 })).toBe('3 of 9 settled. 1 to settle now, 5 later.');
    expect(callsCountLine({ locked: 3, open: 0, deferred: 5, total: 8 })).toBe('3 of 8 settled. 5 later.');
    expect(callsCountLine({ locked: 3, open: 2, deferred: 0, total: 5 })).toBe('3 of 5 settled. 2 to settle now.');
    expect(callsCountLine({ locked: 4, open: 0, deferred: 0, total: 4 })).toBe('4 of 4 settled.');
  });

  it('heads the calls Start to finish, on its page and on the desk plate, in place of the headings’ count', () => {
    const p = partPathFor('calls', { event: { id: 'x', type: 'Birthday' }, calls: { board } });
    expect(p.path.steps[0].heading).toBe('3 of 9 settled. 1 to settle now, 5 later.');
    expect(read('NeuVpParts.jsx')).toContain('list.find((x) => x.heading)');
  });
});
