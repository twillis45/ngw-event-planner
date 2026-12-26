// THE SPACE SPECS NEVER READ THE REAL DATE (12/26/2026). Their made-up plans are dated; on that day the event is "today", the sidebar has no
// Space row and 30 cells went red with no change to the app (CI run 51891142144). Guarded here: the one kit they boot through pins the clock,
// to a day before every date it seeds. No exception list.
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const kit = readFileSync(new URL('../e2e/spaceSheetFixture.mjs', import.meta.url), 'utf8');

test('bootSpace pins the clock before the page loads, to a day before the plans it seeds', () => {
  const boot = kit.slice(kit.indexOf('export const bootSpace'), kit.indexOf('await settled(page);'));
  const pinAt = boot.indexOf('await pinToday(page, SPACE_TODAY);');
  expect(pinAt, 'bootSpace calls pinToday(page, SPACE_TODAY)').toBeGreaterThan(-1);
  expect(pinAt, 'the pin comes before the page is opened').toBeLessThan(boot.indexOf('page.goto('));
  const today = kit.match(/const SPACE_TODAY = '(\d{4}-\d{2}-\d{2})'/)[1];
  const seeded = [...kit.matchAll(/\bdate: '(\d{4}-\d{2}-\d{2})'/g)].map((m) => m[1]);
  expect(seeded.length).toBeGreaterThan(0);
  for (const d of seeded) expect(today < d, `${today} is before the seeded ${d}`).toBe(true);
});
