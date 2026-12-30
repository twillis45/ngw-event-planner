// THE DATED LIST IS NOT AN EDIT. A save carries the plan's open dated items
// (lib/planCalendar withCalendarFeed): derived from the rest of the plan, for
// the feed and the Monday note. The account refresh compares the account copy
// with this device's by content (sameEventContent), and the device's copy is
// saved without that list, so every plan with a date read as "changed on your
// account" and was adopted over this device's copy ("Updated with a newer
// version from your account", caught by nothingIsLostToTheAccountRefresh and
// lodgingReachesTheAccount). The list is no more an edit than the version
// stamp is. Made-up plan.
import { sameEventContent } from '../events';

const plan = { id: 'e1', name: 'Pie night', date: '2026-12-17', timeline: [{ id: 't1', task: 'Order the pies' }] };

test('two copies that differ only in the dated list are the same plan', () => {
  const account = { ...plan, calendarFeed: [{ id: 'task-t1', date: '2026-11-29', kind: 'task', label: 'Order the pies' }] };
  expect(sameEventContent(plan, account)).toBe(true);
});

test('a real difference is still a difference', () => {
  expect(sameEventContent(plan, { ...plan, name: 'Pie night at ours' })).toBe(false);
});

// THE KIND STAMP IS NOT AN EDIT EITHER (12/30/2026): hostv2/src/eventPool.js writes recordKind 'host_event' onto a plan saved without one (absent already
// means that, lib/welcomeGate). Read as an edit, it told her "Updated with a newer version from your account" on every load of a plan nobody had changed.
test('a plan that differs only in the host_event stamp is the same plan; another kind is not', () => {
  expect(sameEventContent({ ...plan, recordKind: 'host_event' }, { ...plan, recordKind: undefined })).toBe(true);
  expect(sameEventContent({ ...plan, recordKind: 'guest_note' }, { ...plan, recordKind: undefined })).toBe(false);
});
