// B1 (review of 71c9e5bbb): the rail's today bead holds the steps that are due now, so it never says
// "Nothing due today" over the hero's "Due now". The late count stays what the verdict says.
import { describe, it, expect } from 'vitest';
import { railBeads, heldToday } from '../src/neuMode.js';

const t = (id, date, extra = {}) => ({ id, kind: 'task', label: id, date, done: false, overdue: false, ...extra });

describe('railBeads and due-now steps', () => {
  it('a due-now step counts on the today bead and is not late', () => {
    const items = [t('a', '2026-12-10', { dueNow: true }), t('b', '2026-12-18'), t('c', '2026-12-20')];
    const today = railBeads(items, '2026-12-18', '2026-12-28').find((b) => b.kind === 'today');
    expect(today.count).toBe(2);
    expect(today.late).toBe(0);
  });
  it('a past step that is neither late nor due now does not count', () => {
    const items = [t('a', '2026-12-10')];
    expect(railBeads(items, '2026-12-18', '2026-12-28').find((b) => b.kind === 'today').count).toBe(0);
  });
  it('heldToday is the one test of "today" for the rail, the tile and Today', () => {
    expect(heldToday(t('a', '2026-12-18'), '2026-12-18')).toBe(true);
    expect(heldToday(t('a', '2026-12-10', { dueNow: true }), '2026-12-18')).toBe(true);
    expect(heldToday(t('a', '2026-12-10'), '2026-12-18')).toBe(false);
    expect(heldToday(t('a', '2026-12-19'), '2026-12-18')).toBe(false);
  });
});
