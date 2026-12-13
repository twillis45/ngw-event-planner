// A trip says who arrives, never "Doors" or "guests" (owner 12/13/2026). The wording is pinned in
// src/lib/__tests__/arrivalWords.test.js; this pins that the screens READ it instead of hard-coding the party words.
import { test, expect } from 'vitest';
import fs from 'node:fs';
const read = (p) => fs.readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');

test('the Date page takes its time word from arrivalWords, not a literal Doors', () => {
  const s = read('DatePartPage.jsx');
  expect(s).toMatch(/arrivalWords\(event\)\.time/);
  expect(s).not.toMatch(/\? 'Dinner' : 'Doors'/);
});
test('the Day page names its list and its phases per event', () => {
  const s = read('DayPage.jsx');
  expect(s).toMatch(/arrivalWords\(event\)\.dayList/);
  expect(s).toMatch(/TRIP_PHASE_LABEL\[p\.id\]/);
  expect((s.match(/\bDAY_OF_LIST_LABEL\b/g) || []).length).toBe(1);   // the import only
});
