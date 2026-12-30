// ─── THE HONESTY FIXES OF 12/30/2026 REACH THE SCREENS ──────────────────────────────────────────────────────────
// The rules themselves are executed in src/lib/__tests__; these say the screens read them.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const shell = read('HostShellV2.jsx');

describe('the calendar names a far date', () => {
  it('reads nextDueWords, not a weekday of its own', () => {
    const rail = read('NeuCalendarRail.jsx');
    expect(rail).toContain('nextDueWords(nextOpen.date, today)');
    expect(rail).not.toMatch(/weekday: 'long' \}\)/);
  });
});

describe('the contract reading', () => {
  const panel = shell.slice(shell.indexOf('data-contract-extract '), shell.indexOf('The second insurance row that sat here'));
  it('writes every model-written date out', () => {
    for (const raw of ['a.task', 'a.due_date', 'd.label', 'd.date', 'ex.cancellation_policy']) expect(panel).toContain(`isoDatesInWords(${raw})`);
  });
  it('says to verify it once', () => {
    expect(panel.match(/Check it against your contract/g)).toHaveLength(1);
    expect(panel).not.toContain('{ex.disclaimer}');
  });
});

describe('a total with bookings unpriced', () => {
  const kit = read('PartsKitV2.jsx');
  it('every money screen reads the rule', () => {
    expect(shell).toContain('leftOut: spend.leftOut || [], listOnly: !!spend.listOnly };');
    expect(shell).toContain("costLabel={expectedLabel(moneyFigures(money), 'What it should cost')}");
    expect(kit).not.toContain('<span>What it should cost</span>');
    expect(kit).not.toContain('booked: s.booked, notBooked: s.notBooked });');
    expect(read('NeuMoneyHead.jsx')).not.toContain('<small>Expected</small>');
    expect(read('NeuNotInTotal.jsx')).toContain('data-notin-bookings');
  });
});
