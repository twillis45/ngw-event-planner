// A PLAN MADE THROUGH CREATE IS ASKED "BY NAME?" (signed-in walk, 11/29/2026).
// Create always wrote guestMode 'count', a default she never chose, so the Guests
// kit took the by-name question as answered and her path skipped Names. The
// value stays (the engine sizes from it); where it came from is now recorded:
// Create writes guestModeSource 'default', her answer writes 'host', and the kit
// asks while the mode is only a default. A plan from before this has no source
// and is not asked again. Made-up words only.
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { guestQuestions } from '../guestPath';
import { modeEdit } from '../guestEdits';

const NOW = new Date('2026-11-01T15:00:00Z');
const build = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text), id: 'cust-test-mode', rsvpCode: 'R'.repeat(22), now: NOW });

test('Create keeps the headcount the engine sizes from, and says it was a default', () => {
  const ev = build('Thanksgiving for 12 on November 26, 2026');
  expect(ev.guestMode).toBe('count');
  expect(ev.guestModeSource).toBe('default');
});

test('the kit asks a Create-made plan whether to track names', () => {
  const ev = build('Thanksgiving for 12 on November 26, 2026');
  expect(guestQuestions(ev)).toContain('mode');
});

test('her answer, either way, is hers and is not asked again', () => {
  const ev = build('Thanksgiving for 12 on November 26, 2026');
  for (const m of ['count', 'list']) {
    const after = { ...ev, ...modeEdit(m).patch };
    expect(after.guestModeSource).toBe('host');
    expect(guestQuestions(after)).not.toContain('mode');
  }
});

test('a plan from before this (no source) is not asked again', () => {
  expect(guestQuestions({ guestMode: 'count', guestEstimate: 12, guestCountSource: 'host' })).not.toContain('mode');
});
