// ─── A VENDOR PROMISE HAS ONE RECORD, ONE WRITER, AND ITS ROW OPENS ON IT ───
// Owner, 12/26/2026: "why isn't next steps and cal connected to the same
// source". The Calendar listed "Tasting(s) complete" as past due, and the only
// control that clears it (the vendor card) drew the first three open promises
// in playbook order, so the eleventh could not be reached.
// The one-writer gate is in hostv2/test/theLateCountOpensWhereTheRowsAre.test.mjs.
import { openPromisesFor, promiseDonePatch } from '../vendorAccountability/derive';
import { calendarItems } from '../planCalendar';
import { resolveRoute } from '../routeResolver';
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
