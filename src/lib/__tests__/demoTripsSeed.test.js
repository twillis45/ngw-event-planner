// The demo bar's Seed makes the Retirement Party AND two trips that exercise lodging and trips (owner 12/15/2026:
// "inject a sample that will show lodging and trips"). Samples only: every id starts 'demoqa-', nothing is looked up,
// and Seed / re-Seed / Remove can never touch a real event.
import { buildDemoEvent, buildDemoTrips, withDemoSeeded, withDemoRemoved, isDemoEvent, DEMO_ID_PREFIX } from '../demoSeed';
import { isPairTrip, lodgingStage } from '../lodgingIntel';
import { tripCompanies } from '../companyContacts';
import { groundBookings, insuranceOf } from '../tripArrangements';
import { spanNights } from '../dates';

const NOW = 1783300000000;
const daysOut = (iso) => Math.round((Date.parse(iso + 'T12:00:00') - NOW) / 86400000);
const [couples, group] = buildDemoTrips(NOW);

describe('the two trip samples', () => {
  test('ids are demoqa- samples and fresh per seed', () => {
    for (const e of [couples, group]) expect(e.id.startsWith(DEMO_ID_PREFIX)).toBe(true);
    expect(couples.id).not.toBe(group.id);
    const [c2] = buildDemoTrips(NOW + 60000);
    expect(c2.id).not.toBe(couples.id);
  });

  test('Couples Trip: a pair trip, a destination, 60 to 90 days out, nights counted', () => {
    expect(couples.type).toBe('Couples Trip');
    expect(isPairTrip(couples)).toBe(true);
    expect(couples.isDestination).toBe(true);
    expect(couples.venueCity).toBeTruthy();
    expect(daysOut(couples.date)).toBeGreaterThanOrEqual(60);
    expect(daysOut(couples.date)).toBeLessThanOrEqual(90);
    expect(spanNights(couples)).toBeGreaterThan(0);
  });

  test('Couples Trip: Go look is reachable (no stay yet), with flights, a ride, cover', () => {
    expect(lodgingStage(couples).stage).toBe('looking');
    expect(couples.flights.options.some((o) => o.status === 'chosen')).toBe(true);
    expect(groundBookings(couples).length).toBeGreaterThan(0);
    expect(insuranceOf(couples).name).toBeTruthy();
  });

  test('Group Trip: 8 people, a booked stay with typed share and deposit only, the travel question answered', () => {
    expect(group.type).toBe('Group Trip');
    expect(group.guestCount).toBe(8);
    expect(isPairTrip(group)).toBe(false);
    expect(group.isDestination).toBe(true);     // "Is anyone traveling in?" answered yes
    expect(daysOut(group.date)).toBeGreaterThanOrEqual(60);
    expect(daysOut(group.date)).toBeLessThanOrEqual(90);
    expect(lodgingStage(group).stage).toBe('booked');
    expect(group.lodging.totalCost).toBeGreaterThan(0);
    expect(group.lodging.depositEach).toBeGreaterThan(0);
    expect(group.lodging.collected).toBeUndefined();   // typed amounts only: nothing is collected
    expect(group.flights.options.length).toBeGreaterThan(0);
    expect(groundBookings(group).length).toBeGreaterThan(0);
    expect(insuranceOf(group).name).toBeTruthy();
  });

  test('contacts: only the verified phones; every other company shows no phone (Add a phone)', () => {
    const VERIFIED = { Delta: '800-221-1212', Frontier: '602-333-5925', Amtrak: '800-872-7245' };
    for (const e of [couples, group]) {
      const list = tripCompanies(e);
      expect(list.length).toBeGreaterThanOrEqual(4);
      const unverified = list.filter((c) => c.phone && VERIFIED[c.name] !== c.phone).map((c) => c.name);
      expect(unverified).toEqual([]);
      expect(list.some((c) => c.phone)).toBe(true);
      expect(list.some((c) => !c.phone)).toBe(true);
    }
    const names = [...tripCompanies(couples), ...tripCompanies(group)].map((c) => c.name);
    for (const n of ['Delta', 'Frontier', 'Amtrak']) expect(names.some((x) => x.startsWith(n))).toBe(true);
  });
});

describe('Seed and Remove never touch a real event', () => {
  const real = Object.freeze({ id: 'cust-real-wedding', name: 'Real Wedding', type: 'Wedding', guests: [{ id: 'g1', name: 'Ana' }], vendors: [{ id: 'v1', name: 'Caterer' }], date: '2027-05-01' });
  const lookalikes = [
    { id: 'demo-jun', name: 'Juneteenth Cookout' },          // the app's own sample prefix
    { id: 'test-cookout', name: 'QA fixture' },
    { id: 'xdemoqa-1', name: 'prefix not at the start' },
    { id: 'DEMOQA-1', name: 'wrong case' },
    { id: 'demoqa', name: 'no dash' },
  ];
  const snap = (x) => JSON.stringify(x);
  const before = snap([real, ...lookalikes]);

  test('Seed makes 3 samples, keeps every real event byte for byte, removes nothing real', () => {
    const { events, removed } = withDemoSeeded([real, ...lookalikes], NOW);
    expect(removed).toEqual([]);
    expect(events.filter(isDemoEvent)).toHaveLength(3);
    expect(events.filter((e) => !isDemoEvent(e)).map(snap)).toEqual([real, ...lookalikes].map(snap));
    expect(snap([real, ...lookalikes])).toBe(before);
  });

  test('re-Seed replaces only demoqa- samples; Remove strips exactly the 3', () => {
    const first = withDemoSeeded([real, ...lookalikes], NOW);
    const second = withDemoSeeded(first.events, NOW + 60000);
    expect(second.removed.sort()).toEqual(first.events.filter(isDemoEvent).map((e) => e.id).sort());
    expect(second.removed.every((id) => id.startsWith(DEMO_ID_PREFIX))).toBe(true);
    expect(second.events.filter(isDemoEvent)).toHaveLength(3);
    expect(second.events.filter((e) => !isDemoEvent(e)).map(snap)).toEqual([real, ...lookalikes].map(snap));
    const gone = withDemoRemoved(second.events);
    expect(gone.removed).toHaveLength(3);
    expect(gone.removed.every((id) => id.startsWith(DEMO_ID_PREFIX))).toBe(true);
    expect(gone.events.map(snap)).toEqual([real, ...lookalikes].map(snap));
  });

  test('what `removed` can contain: for any list, only demoqa- ids (the ones the host passes allowRemovingUserEvents for)', () => {
    const pool = [real, ...lookalikes, buildDemoEvent(NOW), ...buildDemoTrips(NOW), { id: 7 }, null, undefined, {}];
    for (let mask = 0; mask < 1 << pool.length; mask += 37) {
      const list = pool.filter((_, i) => mask & (1 << i));
      for (const r of [withDemoSeeded(list, NOW).removed, withDemoRemoved(list).removed]) {
        expect(r.every((id) => typeof id === 'string' && id.startsWith(DEMO_ID_PREFIX))).toBe(true);
      }
    }
  });

  test('the landing event (last sample) is the Couples Trip', () => {
    const { events } = withDemoSeeded([real], NOW);
    expect(events.filter(isDemoEvent).pop().type).toBe('Couples Trip');
  });
});
