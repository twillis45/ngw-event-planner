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
  it('every name the shell takes from neuMode is used', () => {
    const shell = read('HostShellV2.jsx');
    const line = /^import \{([^}]*)\} from '\.\/neuMode\.js';.*$/m.exec(shell);
    const rest = shell.replace(line[0], '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');   // comments naming a reader are not a use
    expect(line[1].split(',').map((n) => n.trim()).filter((n) => !new RegExp('\\b' + n + '\\b').test(rest))).toEqual([]);
  });
  it('every memo that reads the clock, and the plan, is re-read on a new day', () => {
    const lines = read('HostShellV2.jsx').split('\n');
    const stale = [];
    lines.forEach((l, i) => {
      if (!l.includes('useMemo(')) return;
      let body = l, depth = l.split('(').length - l.split(')').length, j = i;
      while (depth > 0 && j < lines.length - 1) { j += 1; body += '\n' + lines[j]; depth += lines[j].split('(').length - lines[j].split(')').length; }
      if (!/getToday\(|new Date\(\)|Date\.now\(|daysUntil|eventPlan\(/.test(body)) return;
      if (!/\[[^\]]*\btodayKey\b[^\]]*\]\);/.test(body)) stale.push((i + 1) + ': ' + l.trim().slice(0, 60));
    });
    expect(stale).toEqual([]);
  });
  it('a checklist step’s calendar id is built in one place', () => {
    const lib = path.join(SRC, '..', '..', 'src', 'lib');
    const all = [...sources.map((f) => [f, read(f)]), ...fs.readdirSync(lib).filter((f) => /\.js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(lib, f), 'utf8')])];
    expect(all.flatMap(([f, src]) => (src.match(/'task-' \+/g) || []).map(() => f))).toEqual(['planCalendar.js']);
  });
});
