// The machine count behind docs/audits/2026-12-15_TRIP_WORKFLOWS.md: every door of every travel type, and the kind of screen behind it.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { sectionGroups } from '@app/lib/sectionDirectory';
import { isPairEvent } from '@app/lib/playbooks';
import { SCREENS, screenFor } from '../scripts/tripScreenCensus.mjs';

const TYPES = ['Couples Trip', 'Group Trip', 'Wellness Retreat', 'Team Retreat', 'Bachelorette Party', 'Bachelor Party', 'Elopement'];
const travel = { relevant: true, air: { roster: [], conflicts: [] }, ground: { needRide: [], unmatched: [] } };
const doorsOf = (type) => {
  const event = { type, isDestination: true, date: '2027-03-01', endDate: '2027-03-04', lodging: { hotelName: 'X' }, costSharing: true };
  return sectionGroups({ event, travel, outdoor: false }).flatMap((g) => g.rows.map((r) => ({ k: r.k, label: r.label })));
};
const census = {};
for (const type of TYPES) {
  const pair = isPairEvent({ type });
  census[type] = doorsOf(type).map((d) => ({ ...d, ...(screenFor(d.k, pair) || { kind: 'UNLISTED' }) }));
}
describe('the trip door census', () => {
  for (const type of TYPES) it(type + ': every door has a recorded screen kind', () => {
    expect(census[type].filter((d) => d.kind === 'UNLISTED').map((d) => d.k)).toEqual([]);
  });
  it('writes the census the audit quotes', () => {
    const tally = Object.fromEntries(TYPES.map((t) => [t, census[t].reduce((m, d) => ({ ...m, [d.kind]: (m[d.kind] || 0) + 1 }), {})]));
    fs.mkdirSync(path.join(__dirname, '..', 'review-artifacts', 'trip-workflows'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '..', 'review-artifacts', 'trip-workflows', 'door-census.json'), JSON.stringify({ tally, census }, null, 1));
    expect(Object.keys(tally).length).toBe(TYPES.length);
  });
  it('the voiced trips (Couples, Group) name their doors as trips; the other travel types do not yet (recorded, see the audit)', () => {
    const lab = (t, k) => (census[t].find((d) => d.k === k) || {}).label;
    expect(lab('Couples Trip', 'venue')).toBe('Where you’re going');
    expect(lab('Group Trip', 'vendors')).toBe('Bookings');
  });
});
