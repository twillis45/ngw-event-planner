// ─── THE DATE EDITOR SAYS WHAT IT DOES (owner screenshot, iPad dark, 12/8/2026) ──
//
// A dateless event, "Add the day": the host set only "To" (Dec 13) and left
// "From" empty. The grounding line said "One day. Set “To” if it runs longer."
// (To IS set), the button said "Move everything to these dates" (there was no
// first day, nothing to move) and tapping it returned without a word.
//
// ONE helper, `dateEditorSays` (src/lib/eventDates.js), now says the grounding
// line, the confirm label (null hides it) and the guard reason, so the three
// cannot disagree. UX_07: a label does what it says; a tap is never silent.
// Fake days only.
//
// HONEST LIMIT: the census reads HostShellV2.jsx as text; the e2e
// (e2e/theDateEditorSaysWhatItDoes.spec.mjs) drives the real editor.
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dateEditorSays } from '@app/lib/eventDates';

const src = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/HostShellV2.jsx'), 'utf8');
const editor = src.slice(src.indexOf("if (kind === 'date') {"), src.indexOf('AN EVENT SHOULD START WITH A GROUNDED TIME'));

describe('dateEditorSays', () => {
  // PINNED DAY (12/26/2026): a date is written without its year only while that year is the current one, so from 1/1/2027 "Dec 13" read
  // "Dec 13, 2026" and three of these went red with no code change. The day is the owner's screenshot day (12/8/2026).
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-08T12:00:00')); });
  afterAll(() => { vi.useRealTimers(); });
  it('To only: a lone date IS the one day (owner, 12/8/2026), written with no end date', () => {
    const s = dateEditorSays({ dateShown: '', endShown: '2026-12-13', datesToConfirm: false, dirty: true });
    expect(s.line).toBe('One day · Dec 13. Set “From” if it starts earlier.');
    expect(s.button).toBe('Move everything to this date');
    expect(s.guard).toBe(null);
    expect([s.date, s.endDate]).toEqual(['2026-12-13', '']);
  });
  it('To only, and the days owed: still the one day she typed', () => {
    const s = dateEditorSays({ dateShown: '', endShown: '2026-12-13', datesToConfirm: true, dirty: true });
    expect(s.line).toBe('One day · Dec 13. Set “From” if it starts earlier.');
    expect(s.button).toBe('Move everything to this date');
  });
  it('nothing set: asks for the first day, no button, and a guard that says why', () => {
    const s = dateEditorSays({ dateShown: '', endShown: '', datesToConfirm: false, dirty: true });
    expect(s.line).toBe('Set “From” to the first day.');
    expect(s.button).toBe(null);
    expect(s.guard).toMatch(/first day/);
  });
  it('From only: today\'s one-day line and "this date"', () => {
    const s = dateEditorSays({ dateShown: '2026-12-12', endShown: '', datesToConfirm: false, dirty: true });
    expect(s.line).toBe('One day. Set “To” if it runs longer.');
    expect(s.button).toBe('Move everything to this date');
    expect(s.guard).toBe(null);
    expect([s.date, s.endDate]).toEqual(['2026-12-12', '']);
  });
  it('From only with the days owed: asks for the last day', () => {
    const s = dateEditorSays({ dateShown: '2026-12-12', endShown: '', datesToConfirm: true, dirty: true });
    expect(s.line).toBe('Set “To” to the last day.');
    expect(s.button).toBe('Move everything to this date');
  });
  it('both, To after From: today\'s span line and "these dates"', () => {
    const s = dateEditorSays({ dateShown: '2026-12-12', endShown: '2026-12-13', datesToConfirm: false, dirty: true });
    expect(s.line).toBe('Dates · Dec 12–13 (1 night)');
    expect(s.button).toBe('Move everything to these dates');
    expect(s.guard).toBe(null);
    expect([s.date, s.endDate]).toEqual(['2026-12-12', '2026-12-13']);
  });
  it('To not after From: the guard keeps today\'s toast text, and the line says it too', () => {
    for (const end of ['2026-12-12', '2026-12-10']) {
      const s = dateEditorSays({ dateShown: '2026-12-12', endShown: end, datesToConfirm: false, dirty: true });
      expect(s.guard).toBe('The last day has to come after the first day (Dec 12).');
      expect(s.line).toBe(s.guard);
      expect(s.line).not.toMatch(/One day/);
      expect(s.button).toBe('Move everything to this date');
    }
  });
  it('nothing changed: no button, whatever the dates', () => {
    for (const [d, e] of [['2026-12-12', ''], ['2026-12-12', '2026-12-13'], ['', '']])
      expect(dateEditorSays({ dateShown: d, endShown: e, dirty: false }).button).toBe(null);
  });
  it('whatever the inputs: a button always has a day to write, and a guard never sits beside a good span', () => {
    const days = ['', '2026-12-10', '2026-12-12', '2026-12-13'];
    for (const d of days) for (const e of days) for (const dirty of [true, false]) for (const owed of [true, false]) {
      const s = dateEditorSays({ dateShown: d, endShown: e, datesToConfirm: owed, dirty });
      if (s.button) expect(s.date).toMatch(/^\d{4}-\d\d-\d\d$/);
      if (!d && !e) expect(s.button).toBe(null);
      if (d && e > d) expect(s.guard).toBe(null);
      if (s.guard) expect(s.line).toMatch(/first day|last day/);
      expect(typeof s.line).toBe('string');
    }
  });
});

describe('the editor reads the helper and nothing else', () => {
  it('says its line, label and guard through dateEditorSays', () => {
    expect(editor).toMatch(/dateEditorSays\(/);
    expect(editor).not.toMatch(/Move everything to/);
    expect(editor).not.toMatch(/One day\. Set/);
    expect(editor).not.toMatch(/The last day has to come after/);
  });
  it('confirmDate never returns without a word', () => {
    const confirm = editor.slice(editor.indexOf('const confirmDate = () => {'), editor.indexOf('const check = eventDateStatus(v)'));
    expect(confirm).not.toMatch(/if \(!v\) return;/);
    expect(confirm).toMatch(/toast\(/);
    expect(confirm).toMatch(/says\.date/);
  });
});
