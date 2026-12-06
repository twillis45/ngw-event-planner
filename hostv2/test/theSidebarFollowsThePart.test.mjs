// THE SIDEBAR FOLLOWS THE PLAN PART (owner, 12/5/2026). Where a sidebar row is
// a plan part (Date & time, If it rains, the stay, the crab order), its Done
// comes from the part's own verdict, the ledger planRibbon reads, so the row
// and the ribbon can never disagree, and a counted part always has its row.
// Swept over every playbook in four states. Sections with a Start to finish
// page of their own (Venue, Guests & invite, Food, Your money, People you're
// hiring) measure more than their parts and keep their page's rule (owner's
// iPad review, 12/4/2026); that rule is held by theIPadReviewTellsTheTruth.
import { test, expect } from 'vitest';
import { deriveEventPhaseProgress } from '@app/lib/phaseProgress';
import { planRibbon } from '@app/lib/eventOrientation';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { sectionGroups } from '@app/lib/sectionDirectory';
import { placeIsOutdoors } from '@app/lib/placeIntelligence';
import { SECTION_PAGE, sectionOfPart, sectionRowStatus, partsStatus, outdoorsForDoors } from '../src/partPathFor.js';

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
// A page that always disagrees: proves no part row reads a page.
const PAGE_SAYS_OPEN = () => 'open';

test('the mapping: each part sits under one section or is its own row', () => {
  expect(sectionOfPart('location')).toBe('venue');
  expect(sectionOfPart('venueaddress')).toBe('venue');
  expect(sectionOfPart('headcount')).toBe('guests');
  expect(sectionOfPart('food')).toBe('food');
  expect(sectionOfPart('shopping')).toBe('food');
  expect(sectionOfPart('budget')).toBe('budget');
  expect(sectionOfPart('vendors')).toBe('vendors');
  expect(sectionOfPart('rain')).toBe('rain');
  expect(sectionOfPart('lodging')).toBe('lodging');
  expect(sectionOfPart('crabs')).toBe('crabs');
  expect(sectionOfPart('datetime')).toBeNull();
  // The part rows have no page of their own.
  for (const k of ['rain', 'lodging', 'crabs', 'celebration']) expect(SECTION_PAGE[k]).toBeUndefined();
});

for (const { type, ev } of CASES) {
  test(`${type} (${ev.name}): a row that is a plan part agrees with the part, and a counted part has its row`, () => {
    const parts = planRibbon(deriveEventPhaseProgress(ev, NOW), null).parts;
    const doors = new Set(sectionGroups({ event: ev, outdoor: outdoorsForDoors(placeIsOutdoors(ev), parts), passCents: null })
      .flatMap((g) => g.rows.map((r) => r.k)));
    for (const p of parts) {
      const k = sectionOfPart(p.id);
      // Every counted part shows somewhere: its section's door, or its own row.
      if (k && k !== 'celebration') expect([p.id, doors.has(k)]).toEqual([p.id, true]);
      if (k && SECTION_PAGE[k]) continue;
      const held = k ? parts.filter((q) => sectionOfPart(q.id) === k) : [p];
      const s0 = sectionRowStatus(k, held, PAGE_SAYS_OPEN);
      expect([p.id, s0 === 'done']).toEqual([p.id, held.every((q) => q.handled)]);
      expect(s0).toBe(partsStatus(held));
    }
  });
}

test('the premise holds: the sweep has a Date & time ✓ whose page path is still open, and a type-outdoor rain part', () => {
  const offered = CASES.filter(({ ev }) => ev.id === 's-offer')
    .map(({ ev }) => planRibbon(deriveEventPhaseProgress(ev, NOW), null).parts.find((p) => p.id === 'datetime'));
  expect(offered.some((p) => p && p.handled)).toBe(true);
  const typeRain = CASES.filter(({ ev }) => ev.id === 's-near' && !placeIsOutdoors(ev))
    .some(({ ev }) => planRibbon(deriveEventPhaseProgress(ev, NOW), null).parts.some((p) => p.id === 'rain'));
  expect(typeRain).toBe(true);
});
