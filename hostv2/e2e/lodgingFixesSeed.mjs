// Shared seeds for the lodging fixes specs (2026-12-14). Not a spec. Made-up plans only.
import { quietDateIn } from './fixtures.mjs';

export const dateIn = (n) => quietDateIn(n);
// quietDateIn skips busy days, so two nearby offsets can land on the same day: the end is counted from the real start.
export const dateAfter = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const G_START = dateIn(90);
const C_START = dateIn(178);
// A group trip, 8 guests, a house RENTED and booked by the host: typed total $3,200, the picked listing $2,180.
export const groupBooked = (over = {}) => ({
  id: 'e2e-lf-group', name: 'Girls Trip', type: 'Group Trip', isDestination: true, venueCity: 'Nashville', venueState: 'TN',
  date: G_START, endDate: dateAfter(G_START, 3), guestMode: 'count', guestEstimate: 8, guestCount: 8, guestCountSource: 'host',
  totalBudget: 4800, vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 3200, actual: 0 }],
  lodgingOptions: [{ id: 'o1', label: 'Lakeside House', url: 'https://www.airbnb.com/rooms/20421338', sleeps: 10, totalPrice: 2180, fees: 0, status: 'chosen' }],
  lodging: { hotelName: 'Lakeside House', rate: 727, url: 'https://www.airbnb.com/rooms/20421338', from: 'typed off the confirmation', code: 'CONF-12345', bookingCode: 'CONF-12345', totalCost: 3200, deadline: dateIn(60) },
  ...over,
});
export const coupleBooked = (over = {}) => ({
  id: 'e2e-lf-couple', name: 'Anniversary', type: 'Couples Trip', isDestination: true, venueCity: 'Charleston', venueState: 'SC',
  date: C_START, endDate: dateAfter(C_START, 4), guestMode: 'count', guestEstimate: 2, guestCount: 2, guestCountSource: 'host',
  totalBudget: 3000, vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  budget: [{ id: 'trip-stay', category: 'The stay', budgeted: 1480, actual: 0 }],
  lodging: { hotelName: 'The Harbor Inn', from: 'typed off the confirmation', code: 'HI-77', totalCost: 1480 },
  ...over,
});

// Open the lodging cockpit (its own page) on a seeded plan.
export const bootCockpit = async (page, ev) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('lfseeded')) return; sessionStorage.setItem('lfseeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1');
  }, ev);
  await page.goto('./?demo=lodging');
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
};
export const bodyText = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
