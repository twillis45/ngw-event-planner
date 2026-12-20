// ─── FOUR GROUP TRIP ROWS LAND WHERE THE WORK IS (11/21/2026) ────────────────
//
// "Book the place" opened the add-a-vendor field; "Reserve the group dinners"
// opened the Space list ("table"); "Send a short list of house norms" opened
// People you're hiring ("rental"); "search the listing's address" opened Your
// money ("pay"). Each now lands where that work is done: the stay, the
// bookings, Updates to everyone, the stay. The rules were fixed, not the rows.
// Jest twin (with the neighbors that must not move):
// src/lib/__tests__/groupTripRowsLandRight.test.js.
import { test, expect, settled, sheetSettled, dateIn, openSectionByName, checklistActionByTitle, partSurface, partTitle } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'e2e-trip-routes';
const ROWS = {
  book: 'Book the place: check its cancellation policy before you pay, and pay by credit card through the booking site, never by wire transfer, gift card, or a payment app',
  listing: 'Before you pay, search the listing\'s address with the owner\'s name. If other ads show the same address under a different name, it is probably a scam',
  dinners: 'Reserve the group dinners. A table for the whole group needs a booking',
  norms: 'Send a short list of house norms, including the booking site\'s rule against parties at a rental',
};
const EVENT = {
  id: ID, name: 'Nashville Weekend', type: 'Group Trip', date: dateIn(40), endDate: dateIn(42),
  createdAt: new Date(Date.now() - 60 * 864e5).toISOString(),
  venue: 'Nashville, TN', venueCity: 'Nashville', venueState: 'TN',
  guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', guests: [{ id: 'g1', name: 'Ana Ruiz' }],
  vendors: [], budget: [], foodChoices: {},
  timeline: Object.entries(ROWS).map(([k, task]) => ({ id: `pbt-${ID}-${k}`, task, leadDays: 35, week: '5 weeks out', done: false, owner: '', category: 'planning', phase: 'logistics' })),
};

const tapRow = async (page, task, label, query = '', synced = false) => {
  await page.route(`${API}/api/events/${ID}/announcements`, (r) => r.fulfill({ status: 200,
    json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } }));
  await page.addInitScript(([ev, sync]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    // Saved to an account: updates go out only from a plan that is (the kit's rule).
    if (sync) localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [ev.id]: new Date().toISOString() }));
  }, [EVENT, synced]);
  await page.goto('?elegant=1' + query);
  await settled(page);
  await openSectionByName(page, 'Your checklist');
  await sheetSettled(page);
  // The step's own button: Up next's lit button when this step is next, else
  // the one inside the step, opened in place (cohesion batch D, 11/24/2026).
  const lead = task.split(/:| — |; | \(|\. /)[0];
  const btn = await checklistActionByTitle(page, lead);
  await expect(btn).toHaveText(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( →)?$`));
  await btn.click();
};
const atTheStay = (page) => expect.poll(async () => /[?&]demo=lodging\b/.test(page.url())
  || (await partTitle(page).allInnerTexts()).includes('Travel & where everyone stays'), { timeout: 15_000 }).toBe(true);

test('"Book the place" opens Where everyone stays', async ({ page }) => {
  await tapRow(page, ROWS.book, 'Open where everyone stays');
  await atTheStay(page);
});

test('"search the listing\'s address" opens Where everyone stays', async ({ page }) => {
  await tapRow(page, ROWS.listing, 'Open where everyone stays');
  await atTheStay(page);
});

// A trip names that section "Bookings", not "People you’re hiring" (sectionDirectory VOICE.trip.vendors, 2d7882050, 12/12/2026: Plan rows speak the
// workflow), so the title is read from the one table the shell reads.
test('"Reserve the group dinners" opens the vendors section (a trip\u2019s Bookings), not the Space list', async ({ page }) => {
  const { rowVoice } = await loadRootLib('sectionDirectory.js', { bundle: true });
  await tapRow(page, ROWS.dinners, 'Open hiring');
  await sheetSettled(page);
  await expect(partTitle(page)).toHaveText(rowVoice(EVENT, 'vendors').label);
});

// ?parts=old: the old Guest list's updates panel. On the default path the row
// opens the kit's Updates and questions (main's F-04/F-06); the next test.
test('?parts=old: "Send a short list of house norms" opens Updates to everyone on the Guest list', async ({ page }) => {
  await tapRow(page, ROWS.norms, 'Open updates to everyone', '&parts=old');
  await sheetSettled(page);
  const box = partSurface(page).locator('[data-host-updates]');
  await expect(box).toBeVisible();
  await expect(box.getByRole('textbox', { name: 'Your update to every guest' })).toBeInViewport();
});

// THE DEFAULT PATH (#417): the same row opens Updates and questions, its
// update to every guest in view.
test('the default path: "Send a short list of house norms" opens Updates and questions, the update in view', async ({ page }) => {
  await tapRow(page, ROWS.norms, 'Open updates to everyone', '', true);
  const kit = page.locator('[data-guests-kit="updates"]');
  await expect(kit).toBeVisible();
  // The kit's composer starts closed (12/17/2026, G3): its one key, "Write an update", is what is in view; the field it opens was renamed
  // "The news for every guest" in the 12/11 redesign (theKitUpdateIsWrittenFromThePlan.spec.mjs pins it); the old Guest list keeps its name.
  await expect(kit.locator('[data-update-open]')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Guest list' })).toHaveCount(0);
});
