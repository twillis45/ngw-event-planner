// CalendarSheet and RemindersSheet each carried a split(':') clock12 that turned a stored "5:30 PM" into 5:00 AM (Opus round-6 review P2-2).
// They import the shared reader now. The sheets need an open state and a full plan to render, so this pins the source and the shared reader's answer.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { clock12 } from '@app/lib/clock';

const src = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
describe('the calendar and reminder sheets read a stored time through lib/clock', () => {
  it.each(['CalendarSheet.jsx', 'RemindersSheet.jsx'])('%s imports clock12 and keeps no copy', (f) => {
    const s = src(f);
    expect(s).toMatch(/import \{ clock12 \} from '@app\/lib\/clock'/);
    expect(s).not.toMatch(/const clock12 = /);
    expect(s).not.toMatch(/split\(':'\)\.map\(Number\)/);
  });
  it('the shared clock12 reads "5:30 PM" and "17:30" alike', () => {
    expect(clock12('5:30 PM')).toBe('5:30 PM');
    expect(clock12('17:30')).toBe('5:30 PM');
  });
});
