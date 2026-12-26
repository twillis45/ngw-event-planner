// ONE SOURCE FOR THE IDLE FACE (owner 12/25/2026): the late count and the "One thing first" job are never derived a second time.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { lateCount, calendarLate } from '../src/neuMode.js';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const sources = fs.readdirSync(SRC).filter((f) => /\.jsx?$/.test(f));

describe('the idle face reads one source', () => {
  it('lateCount: the calendar’s late rows, else the plan’s late asks', () => {
    const today = '2026-12-25';
    const late = [{ kind: 'task', date: '2026-12-20', done: false, overdue: true }];
    const queue = [{ dueInDays: -3 }, { dueInDays: -1 }, { dueInDays: 4 }];
    expect(lateCount(late, queue, {}, today)).toBe(calendarLate(late, today));
    expect(lateCount([], queue, {}, today)).toBe(2);
    expect(lateCount([], [], {}, today)).toBe(0);
  });
  it('the "calendar, else plan" fallback is written once', () => {
    const copies = sources.flatMap((f) => (read(f).match(/calendarLate\([^\n]*\|\|\s*queueLate\(/g) || []).map(() => f));
    expect(copies).toEqual(['neuMode.js']);
  });
  it('the face’s job comes from Next step’s ask, and its past due from lateCount', () => {
    const day = read('DayPage.jsx');
    expect(day).toContain('first: nextAsk || null');
    expect(day).toContain('lateCount(items, queue, event, today)');
    expect(read('HostShellV2.jsx')).toContain('nextAsk: heroAskText, queue, onDate: setTodayKey');
  });
});
