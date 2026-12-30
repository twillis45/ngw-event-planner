// A WORD BESIDE EVERY MARK: THE ONLY ONES WITHOUT (owner 12/29/2026, "Build B, with a word beside every mark"; owner 12/30/2026, "Yes, skip the word"
// for step trackers and checkbox/tick rows). wordlessMarkExceptions.json is that list, each entry naming its file and the ruling. It only shrinks:
// the ids allowed are written here, an entry whose mark has left its file must go, and a second mark of the same kind in a file fails.
// The words themselves are measured in the browser: e2e/everyMarkHasItsWord.spec.mjs.
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';

const at = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const list = JSON.parse(at('./wordlessMarkExceptions.json'));
const RULED = ['plan-strip', 'guest-step-lights', 'date-step-lights', 'hiring-step-dots', 'lodging-step-keys', 'day-start-to-finish', 'part-start-to-finish', 'after-step-rows',
  'day-of-kit-ticks', 'day-agenda-ticks', 'day-morning-ticks', 'weather-check-ticks', 'day-page-check-ticks', 'shell-check-ticks'];
const times = (file, mark) => at('../src/' + file).split(mark).length - 1;

describe('the marks that stand without a state word are a short, owned list', () => {
  test('nothing is on it that the owner did not rule on', () => {
    expect(list.entries.map((e) => e.id).filter((id) => !RULED.includes(id))).toEqual([]);
  });
  test('every entry names its file, its kind, who owns it and the ruling', () => {
    for (const e of list.entries) {
      expect(e.file, e.id).toMatch(/\.jsx$/);
      expect(['step tracker', 'tick row'], e.id).toContain(e.kind);
      expect(e.owner, e.id).toBeTruthy();
      expect(e.ruling, e.id).toContain('12/30/2026');
    }
  });
  test('each entry’s mark is still in its file, and no more often than listed', () => {
    for (const e of list.entries) expect(times(e.file, e.mark), e.id + ' in ' + e.file).toBe(e.sites);
  });
});
