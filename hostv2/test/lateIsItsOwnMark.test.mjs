// LATE OR BROKEN IS THE AMBER "!", NEEDS YOU IS PLAIN AMBER (owner 12/29/2026, mockup B). A late row that draws is-needs reads as "your turn" and
// loses the lateness, so no mark's state may be chosen from a late / overdue / behind reading and land on is-needs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getActionReason } from '@app/lib/actionReason';

const SRC = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.jsx'));
const LATE_THEN_NEEDS = /(\blate(\s*>\s*0)?|\.late(\s*>\s*0)?|'overdue'|\bbehind(N\s*>\s*0)?)\s*\?\s*'\s?is-needs'/;
const LATE_WORD = /className="neu-light is-needs"[^>]*\/>\s*(Behind|Late)\b/;

describe('a late mark is is-late, never is-needs', () => {
  it('no component picks is-needs from a late reading', () => {
    const bad = files.flatMap((f) => fs.readFileSync(path.join(SRC, f), 'utf8').split('\n')
      .map((l, i) => (LATE_THEN_NEEDS.test(l) || LATE_WORD.test(l) ? `${f}:${i + 1}` : null)).filter(Boolean));
    expect(bad).toEqual([]);
  });
});

describe('a reason that says a step is past its day says so as data', () => {
  const now = new Date('2026-12-15T10:00:00');
  it('marks "N days late" late, and a coming date not', () => {
    const late = getActionReason({ title: 'Buy ice', dueInDays: -20 }, { now });
    expect(late.text).toMatch(/days late/);
    expect(late.late).toBe(true);
    const soon = getActionReason({ title: 'Buy ice', dueInDays: 3 }, { now });
    expect(soon.text).toMatch(/^by /);
    expect(soon.late).toBeUndefined();
  });
});
