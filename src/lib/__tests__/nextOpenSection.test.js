// ─── WHEN A SECTION IS DONE, GO TO THE NEXT (owner, 12/5/2026) ──────────────
// "Other than next the section completion should go to the next." The owner
// approved the rule on 12/5/2026: when the section she is on turns Done because
// of what she did, she goes to the next section that still has open work, in
// Your plan's own order. This file pins the one function that picks it.
//
// Rows come in the order Your plan draws them, each with the status Your plan
// shows: 'now' (Needs you), 'open', 'done', or null for a tool with no status
// (Calendar, Messages…). Only 'now' and 'open' are open work.

import { nextOpenSection, sectionGroups } from '../sectionDirectory';

const rows = (spec) => spec.map(([k, status]) => ({ k, status }));

describe('nextOpenSection', () => {
  const plan = rows([
    ['part:datetime', 'done'], ['venue', 'open'], ['guests', 'now'], ['food', 'done'],
    ['tasks', null], ['calendar', null], ['decisions', 'done'], ['risks', 'open'],
    ['messages', null], ['meaning', 'done'], ['family', null],
  ]);

  test('the next row after the finished one with open work, in order', () => {
    expect(nextOpenSection(plan, 'decisions')).toBe('risks');
    expect(nextOpenSection(plan, 'venue')).toBe('guests');
  });

  test('Done rows and rows with no status are skipped', () => {
    expect(nextOpenSection(plan, 'food')).toBe('risks');
  });

  test('Needs you and Open both count as open work', () => {
    expect(nextOpenSection(plan, 'part:datetime')).toBe('venue');
    expect(nextOpenSection(plan, 'venue')).toBe('guests');
  });

  test('it wraps once, from the end of the list to the start', () => {
    expect(nextOpenSection(plan, 'meaning')).toBe('venue');
  });

  test('null when nothing else is open', () => {
    const allDone = rows([['venue', 'done'], ['guests', 'done'], ['calendar', null], ['meaning', 'done']]);
    expect(nextOpenSection(allDone, 'meaning')).toBeNull();
  });

  test('it never returns the finished section itself, even if it reads open again', () => {
    const one = rows([['venue', 'done'], ['risks', 'open']]);
    expect(nextOpenSection(one, 'risks')).toBeNull();
  });

  test('an unknown starting key starts from the top', () => {
    expect(nextOpenSection(plan, 'nowhere')).toBe('venue');
  });

  test('no rows, or no input, is null and never throws', () => {
    expect(nextOpenSection([], 'venue')).toBeNull();
    expect(nextOpenSection(null, 'venue')).toBeNull();
    expect(nextOpenSection(undefined)).toBeNull();
  });

  test('sweep: every row sectionGroups draws is a candidate, in its drawn order', () => {
    const keys = sectionGroups({
      event: { costSharing: true, lodging: { name: 'x' } },
      travel: { relevant: true, air: { roster: [] }, ground: { needRide: [] } },
      crab: true, outdoor: true,
    }).flatMap((g) => g.rows.map((r) => r.k));
    const open = keys.map((k) => ({ k, status: 'open' }));
    keys.forEach((k, i) => expect(nextOpenSection(open, k)).toBe(keys[(i + 1) % keys.length]));
  });
});
