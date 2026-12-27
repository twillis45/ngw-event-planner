// ─── A VENDOR PROMISE HAS ONE RECORD, ONE WRITER, AND ITS ROW OPENS ON IT ───
// Owner, 12/26/2026: "why isn't next steps and cal connected to the same
// source". The Calendar listed "Tasting(s) complete" as past due, and the only
// control that clears it (the vendor card) drew the first three open promises
// in playbook order, so the eleventh could not be reached.
// The one-writer gate is in hostv2/test/theLateCountOpensWhereTheRowsAre.test.mjs.
import { openPromisesFor, promiseDonePatch } from '../vendorAccountability/derive';
import { calendarItems } from '../planCalendar';
import { resolveRoute } from '../routeResolver';
import { serviceStyleDecisionsFor } from '../playbooks/serviceStyles';
import { localISO, getToday } from '../dates';

const inDays = (n) => { const d = getToday(); d.setDate(d.getDate() + n); return localISO(d); };
const vendor = { id: 'v-cat', name: 'Caterer', category: 'Catering', status: 'Contracted', contractSigned: true };
const event = { id: 'e1', type: 'Retirement Party', date: inDays(43), createdAt: inDays(-90), vendors: [vendor], timeline: [] };
const vendorRows = (ev) => calendarItems(ev).items.filter((i) => i.kind === 'vendor');

test('open promises come by due date, late first; the one asked for leads', () => {
  const open = openPromisesFor(vendor, event);
  const dates = open.map((p) => p.dueDate || '9999');
  expect(dates).toEqual([...dates].sort());
  expect(open.findIndex((p) => p.promiseKey === 'tastings_complete')).toBeLessThan(3);
  const last = open[open.length - 1].promiseKey;
  expect(openPromisesFor(vendor, event, last)[0].promiseKey).toBe(last);
  expect(openPromisesFor(vendor, event, last)).toHaveLength(open.length);
});

test('a calendar row names its promise, the route keeps it, and the one writer clears that row', () => {
  const row = vendorRows(event).find((i) => /Tasting/.test(i.label));
  expect(row.route.promiseKey).toBe('tastings_complete');
  expect(resolveRoute(row.route)).toMatchObject({ kind: 'vendors', focus: 'v-cat', vendorSection: 'promises', promiseKey: 'tastings_complete' });
  const done = { ...vendor, ...promiseDonePatch(vendor, row.route.promiseKey) };
  expect(vendorRows({ ...event, vendors: [done] }).map((i) => i.id)).not.toContain(row.id);
});

// ONE RECORD FOR THE TASTING: Food asks "Is there a tasting?"; an answer that there is none settles the vendor's promise.
test.each(['Not offered', 'Skipping it'])('Food’s tasting answered “%s”: the tasting is no longer on the Calendar', (answer) => {
  const ask = serviceStyleDecisionsFor({ foodChoices: { serve_style: 'Buffet', serve_staffing: 'x', serve_chafing: 'x', serve_staff: 'x', serve_guarantee: 'x', serve_deposit: 'x', serve_dietaryMatrix: 'x' } }, null, { usesCaterer: true })
    .find((d) => d.ask === 'Is there a tasting?');
  expect(ask.options).toContain(answer);
  const answered = { ...event, foodChoices: { [ask.id]: answer } };
  expect(vendorRows(event).some((i) => /Tasting/.test(i.label))).toBe(true);
  expect(vendorRows(answered).some((i) => /Tasting/.test(i.label))).toBe(false);
  expect(openPromisesFor(vendor, answered).map((p) => p.promiseKey)).not.toContain('tastings_complete');
  expect(vendorRows(answered)).toHaveLength(vendorRows(event).length - 1);
});

test('a tasting that is only booked is still to do', () => {
  expect(vendorRows({ ...event, foodChoices: { serve_tasting: 'Booked' } }).some((i) => /Tasting/.test(i.label))).toBe(true);
});

// The stay's typed dates say item then place in the "1 late" line (owner 12/26/2026).
test('each late stay date carries its item and its place apart', () => {
  const ev = { ...event, vendors: [], lodging: { hotelName: 'Elm Inn', deadline: inDays(-3) }, moneyDates: { refundDeadline: inDays(-5), installmentDue: inDays(-4), headcountDue: inDays(-2) } };
  const stay = calendarItems(ev).items.filter((i) => String(i.id).startsWith('stay-'));
  expect(stay).toHaveLength(4);
  for (const r of stay) { expect(r.whom).toBe('Elm Inn'); expect(r.label).toBe(`${r.what} · ${r.whom}`); }
});

// "Yes, the list is sent" does not close the allergy list: proof is still needed, and the item says so (owner 12/26/2026).
const SAID = 'You said it’s sent. When they confirm they got it, tap Mark proof on file.';
const allergy = (answer) => {
  const ev = answer ? { ...event, foodChoices: { serve_dietaryMatrix: answer } } : event;
  return {
    promise: openPromisesFor(vendor, ev).find((p) => p.promiseKey === 'allergy_dietary'),
    row: vendorRows(ev).find((i) => /Allergy/.test(i.label)),
  };
};
test('food needs said sent: the allergy list stays open and says proof is wanted', () => {
  const { promise, row } = allergy('Yes, the list is sent');
  expect(promise.hostSaid).toBe(SAID);
  expect(row.said).toBe(SAID);
});
test.each([null, 'Not yet', 'No one has food needs'])('food needs answered %s: the item stays open with no line', (answer) => {
  const { promise, row } = allergy(answer);
  expect(promise.hostSaid).toBeUndefined();
  expect(row.said).toBeUndefined();
});

