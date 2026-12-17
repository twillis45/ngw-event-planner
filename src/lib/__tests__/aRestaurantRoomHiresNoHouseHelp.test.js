// ─── A RESTAURANT'S ROOM HIRES NO HOUSE HELP ─────────────────────────────────
// NYE-25 walkthrough triage (12/16/2026), WP-3 (#22): People you're hiring offered
// a restaurant room "Morning-after cleaning" and a "Late-night food drop (the
// midnight wave, outsourced)" whose do-it-yourself line was "a tray of sliders
// staged in your own oven". Hiring rows now carry the same `whenChoice` gate the
// plan's tasks, risks and purchases carry; the rides row is the host's either way.
import { buildVendorPlan } from '../vendorPlan';

const base = { recordKind: 'host_event', type: "New Year's Eve Party", guestCount: 25, guests: 25, date: '2027-12-31', startTime: '21:00' };
const ROOM = { ...base, venue: 'Harbor Grill, Birch Room, 110 King St, Alexandria, VA', venueKind: 'venue' };
const HOME = { ...base, venue: 'Home', venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA' };
const cats = (ev) => ((buildVendorPlan(ev) || {}).categories || []).map((c) => c.category);

test('at home all three hires are offered', () => {
  const c = cats(HOME);
  expect(c.some((x) => /Rideshare/.test(x))).toBe(true);
  expect(c.some((x) => /Late-night food drop/.test(x))).toBe(true);
  expect(c.some((x) => /Morning-after cleaning/.test(x))).toBe(true);
});
test('in a restaurant room the cleaning and the oven-staged food drop go, the rides stay', () => {
  const c = cats(ROOM);
  expect(c.some((x) => /Rideshare/.test(x))).toBe(true);
  expect(c.some((x) => /Late-night food drop/.test(x))).toBe(false);
  expect(c.some((x) => /Morning-after cleaning/.test(x))).toBe(false);
});
