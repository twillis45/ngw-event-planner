// The engine review of batch 2 (12/29/2026). Each case was probed wrong before the fix.
import { sizingGuests, sizingRange, eventSizing, playbookFoodPlan } from '../playbooks';
import { attendanceStatement } from '../attendanceStatement';
import { inviteHeard } from '../invitesOut';
import { lateChangeRecipients } from '../lateChange';
import { coiBundle } from '../vendorIntelligence';
import { bedroomsNeeded } from '../lodgingIntel';

const rows = (yes, no = 0) => [...Array(yes).fill('Yes'), ...Array(no).fill('No')].map((rsvp, i) => ({ id: 'g' + i, name: 'G' + i, rsvp }));
const ev = (type, typed, guests, over) => ({ id: 'r1', type, date: '2027-06-13', guestCount: typed, guests, ...over });

test.each([['Birthday', 20, 20, 0], ['Birthday', 20, 19, 1], ['Birthday', 20, 15, 8], ['The Cookout', 30, 30, 0], ['The Cookout', 30, 29, 1]])(
  '%s %i typed, %i yes, %i no: the list reached the count, so it is not padded again', (type, typed, yes, no) => {
    expect(sizingGuests(ev(type, typed, rows(yes, no)))).toBe(typed);
  });

test.each([['The Cookout', 30, 29], ['Wedding', 100, 99], ['Birthday', 20, 19]])('%s %i typed, %i yes: the low end is never under the yeses', (type, typed, yes) => {
  const e = ev(type, typed, rows(yes));
  expect(eventSizing(e).floor).toBeGreaterThanOrEqual(yes);
  expect(sizingRange(e).low).toBeGreaterThanOrEqual(yes);
  expect(playbookFoodPlan(e).bandLow).toBeGreaterThanOrEqual(yes);
});

test('a padded number is never called the one she told us', () => {
  const s = attendanceStatement({ type: 'Birthday', date: '2027-06-13', guestEstimate: 60, guests: rows(2) });
  expect(s.preparingFor).toBeGreaterThan(60);
  expect(s.preparingLine).toBe(`The plan buys for ${s.preparingFor}: the 60 you told us to expect, with a few extra.`);
});

test('a number that is exactly hers keeps its sentence', () => {
  const s = attendanceStatement({ type: 'Birthday', date: '2027-06-13', guestCount: 60, guestCountLocked: true, guests: rows(2) });
  expect(s.preparingFor).toBe(60);
  expect(s.preparingLine).toBe('The plan buys for 60 — the larger of your yeses and the number you told us to expect.');
});

test.each(['No', 'Declined', 'Regrets'])('a lone "%s" is not someone who has the details', (rsvp) => {
  const e = { guests: [{ id: 'g1', name: 'Sam', rsvp, phone: '301-555-0101' }] };
  expect(inviteHeard(e)).toBe(false);
  expect(lateChangeRecipients({ ...e, invitesSentAt: '2027-01-01T00:00:00Z' }).text).toEqual([]);
});

test('the insurance bundle skips a recommendation: the step names the required vendor and counts it alone', () => {
  const v = (id, over) => ({ id, name: id, category: 'Catering', status: 'Booked', ...over });
  const b = coiBundle([v('Recommended Co'), v('Required Co', { coiStatus: 'required' })], { type: 'Conference', date: '2027-06-13' });
  expect(b.first.vendor.id).toBe('Required Co');
  expect({ open: b.open, total: b.total }).toEqual({ open: 1, total: 1 });
});

test('an unnamed +1 is a couple for the rooms', () => {
  const guests = [{ id: 'a', name: 'Ana', rsvp: 'Yes', plusOne: '', plusOneMeal: 'Standard' }, { id: 'b', name: 'Bo', rsvp: 'Yes' }];
  expect(bedroomsNeeded({ type: 'Birthday', guestCount: 3, guests })).toMatchObject({ couples: 1 });
});
