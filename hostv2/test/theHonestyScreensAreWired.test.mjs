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
