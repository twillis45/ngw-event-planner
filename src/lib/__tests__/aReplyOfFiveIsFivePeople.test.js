// P8b (NYE list, 12/28/2026). One reply bringing five people, no estimate set: the food plan sized for 5
// and the vendor brief told the caterer 1, because guestCountFor counted guest ROWS. Rows are replies;
// the headcount is the people on them who have not said no (lib/guestTally rosterPeople).
// The guard that no reader falls back to the row count is the shell's test/noReaderCountsRowsAsPeople.test.mjs.
import { guestCountFor } from '../guestCountFor';
import { buildVendorBriefPayload } from '../vendorBrief';
import { attendanceBand, sizingGuests, guestCountResolved, playbookCapacity, sourcedBudget } from '../playbooks';
import { rosterPeople } from '../guestTally';
import { buildVendorPlan } from '../vendorPlan';
import { draftDietaryNote } from '../doItForMe';
import { computeDayAlerts } from '../dayAlerts';
import { decisionConfidence } from '../decisionConfidence';
import { buildVendorCopilotContext } from '../vendorCopilot';
import { buildAssembleRevealStages } from '../assembleRevealEngines';
import { lastHeadcount } from '../roundTwo';
import { answerPlanQuestion } from '../askPlan';
import { bedroomsNeeded } from '../lodgingIntel';
import { buildSeatingPlan } from '../seatingPlan';

const family = { name: 'Dana', rsvp: 'Yes', plusOne: '+2 (Sam + Jo)', kids: 2 };
const gone = { name: 'Lee', rsvp: 'No', plusOne: 'Kim', kids: 3 };
const ev = (guests, more = {}) => ({ id: 'e1', type: 'Cookout', guests, ...more });

describe('a roster headcount is people, not rows', () => {
  test('the caterer is told what the food is sized for', () => {
    const e = ev([family, gone]);
    expect(sizingGuests(e)).toBe(5);
    expect(guestCountFor(e)).toMatchObject({ count: 5, fromHost: true });
    expect(buildVendorBriefPayload({ id: 'v', category: 'Catering' }, e, [], {}).guestCount).toBe(5);
  });

  test('the reader agrees with the food band for every reply state', () => {
    const guests = [family, gone, { rsvp: 'Maybe', plusOne: 'A', kids: 1 }, { rsvp: '', kids: 2 }];
    expect(rosterPeople(guests)).toBe(attendanceBand(ev(guests)).planning);
    expect(guestCountFor(ev(guests)).count).toBe(rosterPeople(guests));
  });

  test('a headcount plan with a list and no number counts the same people', () => {
    const e = ev([family], { guestMode: 'count' });
    expect(attendanceBand(e).planned).toBe(guestCountFor(e).count);
  });

  test('a list where everyone declined is no headcount', () => {
    expect(guestCountFor(ev([gone])).count).toBeNull();
  });

  test('the steps agree a list where everyone declined has no count', () => {
    expect(guestCountResolved(ev([gone]))).toMatchObject({ resolved: false, reason: 'no-count' });
    expect(guestCountResolved(ev([family])).resolved).toBe(true);
  });

  // Rentals, the priced lines and the vendor sizing read the same five as the food.
  test.each(['Cookout', 'Get-Together', 'Wedding'])('%s: one reply of five rents and buys for five', (type) => {
    const byList = { id: 'e2', type, date: '2027-06-12', guests: [family] };
    const byNumber = { id: 'e2', type, date: '2027-06-12', guestEstimate: 5 };
    const qty = (e) => (playbookCapacity(e).items || []).map((r) => [r.key || r.item, r.qty]);
    expect(qty(byList)).toEqual(qty(byNumber));
    const asOf = new Date('2027-05-01T12:00:00');
    const units = (e) => JSON.stringify((sourcedBudget(e, asOf) || {}).steps);
    expect(units(byList)).toBe(units(byNumber));
  });

  test('per-guest vendor prices read the people who said yes, not their rows', () => {
    const e = { id: 'e3', type: 'Wedding', date: '2027-06-12' };
    const prices = (guests) => buildVendorPlan({ ...e, guests }).categories.map((c) => [c.category, c.estimateLow, c.estimateHigh]);
    const oneEach = Array.from({ length: 5 }, () => ({ rsvp: 'Yes' }));
    expect(prices([family])).toEqual(prices(oneEach));
  });

  test('a number she gave still comes first', () => {
    expect(guestCountFor(ev([family], { guestEstimate: 12 })).count).toBe(12);
    expect(guestCountFor(ev([family], { guestCount: 9, guestEstimate: 12 })).count).toBe(9);
  });

  test('the note to the cook says five, not one', () => {
    expect(draftDietaryNote(ev([family, gone]), null).body).toContain('expecting about 5.');
    expect(draftDietaryNote({ id: 'e4' }, null, { guests: [family] }).body).toContain('expecting about 5.');
  });

  test('the day alert plans for five, not one', () => {
    const d = new Date(); const iso = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    const alerts = computeDayAlerts(ev([family, { name: 'Sam', rsvp: '' }], { date: iso, guestMode: 'list' }));
    expect(alerts.find((a) => a.id === 'rsvp-pending').move).toContain('plan for 5 ');
  });

  test('the count step, the vendor helper, the reveal and last time all say five', () => {
    const e = ev([family, gone]);
    expect(decisionConfidence(e, {}).find((i) => i.key === 'guestCount').reason).toMatch(/^5 confirmed/);
    expect(buildVendorCopilotContext({ id: 'v', category: 'Catering' }, e).event.confirmedGuests).toBe(5);
    expect(JSON.stringify(buildAssembleRevealStages(e, null, null, null))).toContain('5 guests, 5 confirmed');
    expect(lastHeadcount(e, null)).toBe(5);
  });

  test('a head count asked about in parts is the whole of them', () => {
    // A plan for 23: the party asked about IS the plan's, so the money question is answered, not declined.
    const got = answerPlanQuestion('will $2000 cover 3 kids plus 20 guests?', { guests: 23, money: { expected: 500, planned: 2000 } });
    expect(got).toMatchObject({ matched: true, route: 'budget' });
  });
});

test('a bedroom count sleeps every plus-one', () => {
  const rows = [{ rsvp: 'Yes', plusOne: '+2 (Sam + Jo)' }, { rsvp: 'Yes' }];
  expect(bedroomsNeeded({ guests: rows })).toMatchObject({ couples: 1, singles: 2, rooms: 3 });
});

// ENG-F2: a guest who declined sleeps at home.
test('a row that declined gets no bedroom: not her partner, not her kids', () => {
  const couple = { name: 'Dana', rsvp: 'Yes', plusOne: 'Sam' };
  expect(bedroomsNeeded(ev([couple, gone], { guestEstimate: 2 }))).toEqual(bedroomsNeeded(ev([couple], { guestEstimate: 2 })));
});

// ENG-F1 (owner, 12/28/2026): kids get chairs.
test('a family of five takes five chairs at its table', () => {
  const p = buildSeatingPlan(ev([{ id: 'f', ...family, table: 1 }], { tableCount: 2, tables: 2 }));
  expect([p.tables[0].count, p.totals.seated]).toEqual([5, 5]);
});
