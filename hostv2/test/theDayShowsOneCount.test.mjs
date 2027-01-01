// 3.8 (audit batch 9): The Day shows one count, and it matches the rows on screen as she ticks and unticks.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { dayMoments } from '../../src/lib/partPathsDay';

const DAY = fs.readFileSync(path.join(import.meta.dirname, '../src/DayPage.jsx'), 'utf8');
const rows = [{ id: 'a' }, { id: 'b', done: true }, { id: 'c' }, { segment: 'her own row, no id' }];

describe('the run of show is counted once', () => {
  it('done plus the rows still listed is the total, ticked or unticked', () => {
    for (const rosDone of [{}, { a: true }, { a: true, c: true }]) {
      const m = dayMoments({ rosDone }, rows);
      expect(m.total).toBe(4);
      expect(m.done + m.open.length).toBe(m.total);
      expect(m.open.map((r) => r.id)).not.toContain('b');
    }
    expect(dayMoments({ rosDone: { a: true } }, rows).done).toBe(2);
  });

  it('the live day says no second count', () => {
    expect(DAY).not.toContain('neu-live-behind');
    expect(DAY).not.toContain('{rows.length} to go');
    expect(DAY).toContain('dayMoments(event, ros)');
  });
});
