// NYE-25 walkthrough triage (12/16/2026), WP-3: three authored lines in the New
// Year's Eve plan said something the party was not. A pourers task named "twenty
// guests" on a party of twenty-five (#105), the flute need was "the full
// headcount" while it counts 1.2 a guest (#126), and a hiring line stopped on
// "not a driver's" (#23). The copy now says what the numbers do.
import { playbookChecklist } from '../playbooks';
import nye from '../playbooks/data/newYearsEveParty';

const ev = { recordKind: 'host_event', type: "New Year's Eve Party", guestCount: 25, guests: 25, date: '2027-12-31', startTime: '21:00', venue: 'Home', venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA' };

test('the pourers task does not name a headcount the party does not have', () => {
  const row = (playbookChecklist(ev) || []).find((r) => /pour_crew/.test(String(r.id)));
  expect(row).toBeTruthy();
  expect(row.task).not.toMatch(/\btwenty\b/i);
});
test('the flute need says the headcount PLUS spares, as its 1.2 a guest does', () => {
  const flute = nye.rentalsGap.find((r) => /flute/i.test(r.item));
  expect(flute.qtyPerGuest).toBeGreaterThan(1);
  expect(flute.item).toMatch(/spares/i);
  expect(flute.item).not.toMatch(/full headcount/i);
});
test('no hiring line ends on a possessive with no noun', () => {
  nye.vendors.forEach((v) => expect(String(v.altToDIY)).not.toMatch(/['’]s$/));
});
