// THE SIDEBAR FOLLOWS THE PLAN PART, EVERY ROW, RANKED (owner, 12/5 and
// 12/6/2026). Every sidebar and Your plan row says what its ledger parts say,
// the ledger planRibbon reads, so a row and the ribbon can never disagree, and
// a counted part always has its row. Since 12/6/2026 (option B) this holds for
// EVERY section, the ones with a Start to finish page included (Venue, Guests
// & invite, Food, Your money, People you're hiring): the 12/4 page rule is
// gone from the sidebar. An open row says how soon: Next (the part Next step
// asks about), Needs you (the next two in the board's order), else Later.
// Swept over every playbook in four states, with Next step quiet and with it
// asking about each open part in turn.
import { test, expect } from 'vitest';
import { deriveEventPhaseProgress } from '@app/lib/phaseProgress';
import { planRibbon } from '@app/lib/eventOrientation';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { sectionGroups } from '@app/lib/sectionDirectory';
import { placeIsOutdoors } from '@app/lib/placeIntelligence';
import { sectionOfPart, outdoorsForDoors, planRowStates, SECTION_PARTS } from '../src/partPathFor.js';
import { PART_NAME } from '../e2e/partNames.mjs';

const NOW = new Date('2026-12-06T12:00:00');
const dayIn = (n) => { const d = new Date(NOW); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const statesFor = (type) => [
  { id: 's-bare', name: 'Bare', type },
  { id: 's-near', name: 'Near', type, date: dayIn(5), startTime: '15:00', startTimeSource: 'host', guestCount: 30, guestCountSource: 'host', totalBudget: 200,
    venueKind: 'home', venue: 'Home', venueCity: 'Springfield', venueState: 'VA', rainPlan: 'Move under the carport', guests: [], vendors: [], budget: [], timeline: [] },
  { id: 's-out', name: 'Outdoors', type, date: dayIn(12), guestCount: 20, guestCountSource: 'host', indoorOutdoor: 'outdoor',
    venueKind: 'home', venue: 'Home', venueCity: 'Springfield', venueState: 'VA', guests: [], vendors: [], budget: [], timeline: [] },
  { id: 's-offer', name: 'Dates offered', type, date: dayIn(20), startTime: '18:00', startTimeSource: 'host', guestCount: 12, guestCountSource: 'host',
    dateOptions: [{ id: 'o1', start: dayIn(20), end: dayIn(20) }, { id: 'o2', start: dayIn(27), end: dayIn(27) }], guests: [], vendors: [], budget: [], timeline: [] },
];
const CASES = ALL_PLAYBOOKS.flatMap((pb) => statesFor(pb.type).map((ev) => ({ type: pb.type, ev })));
// An action Next step could be asking: a phase decision names its part (heroPartId).
const asks = (id) => ({ id: 'phase:' + id, decisionId: 'phase:' + id });
// Every row the list shows: the loose part rows, then every section door.
const rowsOf = (ev, parts) => [
  ...parts.filter((p) => !sectionOfPart(p.id)).map((p) => ({ key: 'part:' + p.id, held: [p], of: (st) => st.part(p.id) })),
  ...sectionGroups({ event: ev, outdoor: outdoorsForDoors(placeIsOutdoors(ev), parts), passCents: null })
    .flatMap((g) => g.rows).map((r) => ({ key: r.k, held: parts.filter((p) => sectionOfPart(p.id) === r.k), of: (st) => st.section(r.k) })),
];

for (const { type, ev } of CASES) {
  test(`${type} (${ev.name}): every row says what its parts say, ranked, and a counted part has its row`, () => {
    const pc = deriveEventPhaseProgress(ev, NOW);
    const quiet = planRibbon(pc, null);
    const open = quiet.parts.filter((p) => !p.handled);
    // Next step quiet, then asking about each open part in turn.
    for (const hero of [null, ...open.map((p) => p.id)]) {
      const queue = hero ? [asks(hero)] : [];
      const rib = planRibbon(pc, queue[0] || null);
      const st = planRowStates(rib, { items: pc.items, queue });
      const rows = rowsOf(ev, rib.parts);
      // Every counted part shows somewhere (the moment has no row of its own).
      for (const p of rib.parts) if (sectionOfPart(p.id) !== 'celebration') expect([p.id, rows.some((r) => r.held.includes(p))]).toEqual([p.id, true]);
      const states = rows.map((r) => ({ key: r.key, s: r.of(st), held: r.held }));
      for (const r of states) {
        // No part, no word: a tool or a place says nothing.
        if (!r.held.length) { expect([r.key, r.s]).toEqual([r.key, null]); continue; }
        // Done exactly when every part the row holds is ✓.
        expect([r.key, r.s === 'done']).toEqual([r.key, r.held.every((p) => p.handled)]);
        // An open row says how soon; there is no bare "open".
        if (r.s !== 'done') expect([r.key, ['next', 'now', 'later'].includes(r.s)]).toEqual([r.key, true]);
      }
      const next = states.filter((r) => r.s === 'next').map((r) => r.key);
      const heroRow = hero ? states.find((r) => r.held.some((p) => p.id === hero)) : null;
      // Exactly one Next, on the hero's part; none while Next step is quiet.
      expect([hero, next]).toEqual([hero, heroRow ? [heroRow.key] : []]);
      // Needs you: the next two open rows, never more.
      const openRows = states.filter((r) => r.s && r.s !== 'done').length;
      expect([hero, states.filter((r) => r.s === 'now').length]).toEqual([hero, Math.min(2, openRows - next.length)]);
    }
  });
}

test('Needs you follows the board’s order: the rows of the next two parts it asks about', () => {
  const ev = statesFor('The Cookout')[0];
  const pc = deriveEventPhaseProgress(ev, NOW);
  const open = planRibbon(pc, null).parts.filter((p) => !p.handled).map((p) => p.id);
  // PREMISE: a bare cookout has four open parts on four different rows.
  expect(open).toEqual(['datetime', 'location', 'headcount', 'budget']);
  const queue = ['budget', 'headcount', 'location', 'datetime'].map(asks);
  const st = planRowStates(planRibbon(pc, queue[0]), { items: pc.items, queue });
  expect([st.section('budget'), st.section('guests'), st.section('venue'), st.part('datetime')]).toEqual(['next', 'now', 'now', 'later']);
  // The same parts in the ledger's own order when the queue names none of them.
  const calm = planRowStates(planRibbon(pc, null), { items: pc.items, queue: [] });
  const ranked = pc.items.filter((i) => !i.handled).sort((a, b) => (a.priority || 9) - (b.priority || 9)).map((i) => i.id);
  const rowState = (id) => (sectionOfPart(id) ? calm.section(sectionOfPart(id)) : calm.part(id));
  expect(ranked.map(rowState)).toEqual(['now', 'now', 'later', 'later']);
});

test(`the premise holds: the sweep has a ${PART_NAME.date} ✓ whose page path is still open, and a type-outdoor rain part`, () => {
  const offered = CASES.filter(({ ev }) => ev.id === 's-offer')
    .map(({ ev }) => planRibbon(deriveEventPhaseProgress(ev, NOW), null).parts.find((p) => p.id === 'datetime'));
  expect(offered.some((p) => p && p.handled)).toBe(true);
  const typeRain = CASES.filter(({ ev }) => ev.id === 's-near' && !placeIsOutdoors(ev))
    .some(({ ev }) => planRibbon(deriveEventPhaseProgress(ev, NOW), null).parts.some((p) => p.id === 'rain'));
  expect(typeRain).toBe(true);
});

// EVERY SECTION THAT HOLDS PARTS IS A DOOR (owner, 12/6/2026). SECTION_PARTS
// put The moment under 'celebration', a trip's dinner sheet, while its door
// on the list is 'meaning' (The moment): the part's state had no row to land
// on. Every section named in SECTION_PARTS must be a row on the list, and The
// moment's state lands on its door.
test('every section that holds parts is a door on the list, and Heart lands on its own', () => {
  const doors = new Set(sectionGroups({ event: { costSharing: true, lodging: [{ name: 'x' }] }, travel: { relevant: true }, crab: { relevant: true }, outdoor: true })
    .flatMap((g) => g.rows).map((r) => r.k));
  expect(Object.keys(SECTION_PARTS).filter((k) => !doors.has(k))).toEqual([]);
  expect(sectionOfPart('moment')).toBe('meaning');
  const rib = { parts: [{ id: 'moment', handled: false }, { id: 'datetime', handled: true }] };
  expect(planRowStates(rib).section('meaning')).not.toBe(null);
});
