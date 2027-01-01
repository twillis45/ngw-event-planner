// ─── THE OLD PATH STILL WORKS (owner, 12/3/2026: the old-path smoke spec) ────
//
// The flip (#417) makes the part pages and the new shell the default. The old
// parts and shell stay behind ?parts=old&shell=old, a link only, until the
// owner cuts them off (no sooner than a month, no later than 6/2/2027). They are
// frozen as of v2026.12.03.1: only security, data-loss and integrity fixes go
// to both paths. Frozen is not the same as unwatched. This spec runs every
// release and proves each old part still does its job: it opens, it renders,
// one real save lands, and the save survives a reload, at phone and iPad widths.
//
// One test per part per width, so a break names the part. Each save is the
// smallest real one the old sheet offers (found by probing each sheet, 12/3),
// read back from the stored plan after the reload, and the part opens again
// after the reload. Made-up plans only; every address is @example.com.
import { test, expect, settled, openSectionByName, goToStage, dateIn } from './fixtures.mjs';

test.use({ shellOld: true, partsOld: true });

const guests = ['Ana Ruiz', 'Ben Ode', 'Cai Lin', 'Dee Park']
  .map((name, i) => ({ id: 'g' + i, name, email: `guest${i}@example.com`, rsvp: 'Yes' }));
const plan = (over = {}) => ({
  id: 'e2e-old-smoke', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: dateIn(-3), date: dateIn(30),
  startTime: '18:00', guestMode: 'list', guestCountSource: 'host', guests, vendors: [], budget: [], timeline: [],
  ...over,
});

const boot = async (page, [w, h], ev) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const sheet = (page) => page.locator('.sheet').last();
// The old sheet, by its title: the old path never shows a part page.
const opened = async (page, title) => {
  await expect(page.locator('#sheet-title')).toHaveText(title, { timeout: 8000 });
  await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
};
const door = (name) => async (page) => { await openSectionByName(page, name, { settle: 600 }); };
// Date & time has no section row on the old shell: the header's date opens it
// (aPhoneReachesDateAndTime), at both widths.
const dateDoor = async (page) => {
  await page.getByRole('button', { name: /^Date & time — (still open|handled)\. Open it\.$/ }).first().click();
};

// part: [open, the sheet's title (null: a stage, not a sheet), render check,
//        the save, the stored read-back, the plan]
const PARTS = {
  venue: {
    open: door('Venue'), title: 'Venue',
    save: async (page) => {
      await sheet(page).getByRole('textbox').first().fill('Lakeside Pavilion');
      await sheet(page).getByRole('button', { name: 'Save', exact: true }).click();
    },
    saved: (e) => e.venue === 'Lakeside Pavilion',
  },
  food: {
    open: door('Food & supplies'), title: 'Food & supplies',
    save: async (page) => {
      await sheet(page).getByRole('button', { name: /Add an item/ }).click();
      await sheet(page).getByLabel('Items to add, one per line').fill('Paper lanterns');
      await sheet(page).getByRole('button', { name: 'Add to the plan' }).click();
    },
    saved: (e) => (e.foodAdd || []).some((x) => x.name === 'Paper lanterns'),
  },
  money: {
    open: door('Your money'), title: 'Your money',
    save: async (page) => { await sheet(page).getByRole('button', { name: /^Plan with \$/ }).click(); },
    saved: (e) => Number(e.totalBudget) > 0,
  },
  vendors: {
    open: door('People you’re hiring'), title: 'People you’re hiring',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'Add', exact: true }).first().click(); },
    saved: (e) => (e.vendors || []).length === 1,
  },
  calls: {
    open: door('Calls to make'), title: 'Calls to make',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'Pin to top' }).first().click(); },
    saved: (e) => (e.decisionPins || []).length === 1,
  },
  checklist: {
    open: door('Your checklist'), title: 'Your checklist',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'Draft my checklist from the playbook' }).click(); },
    saved: (e) => (e.timeline || []).length > 0,
  },
  date: {
    open: dateDoor, title: 'Date & time',
    save: async (page) => {
      const time = sheet(page).getByLabel('What time guests arrive');
      await time.fill('19:30');
      await time.blur();
    },
    saved: (e) => e.startTime === '19:30',
  },
  // UPDATED 12/28/2026 (owner approved): Gear has no old sheet behind it, so the old path opens its page too; the place (Indoors or
  // outside) is on the old Venue sheet's "About the place".
  space: {
    open: door('Gear'), title: null,
    rendered: (page) => page.locator('[data-view="space"]'),
    save: async (page) => {
      await page.locator('[data-borrowed-add]').click();
      const form = page.locator('[data-borrowed-form]');
      await form.getByLabel('What was borrowed').fill('Coffee urn');
      await form.getByRole('button', { name: 'Add it' }).click();
    },
    saved: (e) => (e.borrowed || []).some((b) => b.what === 'Coffee urn'),
  },
  about: {
    open: async (page) => { await openSectionByName(page, 'Venue', { settle: 600 }); await sheet(page).locator('[data-venue-about]').click(); },
    title: 'About the place',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'Indoors', exact: true }).click(); },
    saved: (e) => e.indoorOutdoor === 'indoor',
  },
  seating: {
    open: door('Who sits where'), title: 'Who sits where',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'One table more' }).click(); },
    saved: (e) => e.tables === 2,
  },
  risks: {
    open: door('What could go wrong'), title: 'What could go wrong',
    save: async (page) => { await sheet(page).getByRole('button', { name: 'I’ve covered this' }).first().click(); },
    saved: (e) => Object.keys(e.riskStatus || {}).length === 1,
  },
  meaning: {
    open: door('Make it yours'), title: 'Make it yours',
    save: async (page) => {
      await sheet(page).getByRole('textbox').first().fill('Rosa, turning forty');
      await sheet(page).getByRole('button', { name: 'Save it' }).click();
    },
    saved: (e) => e.honoree === 'Rosa, turning forty',
  },
  day: {
    // The Day is a stage, not a sheet: its safety checks are the save.
    open: async (page) => { await goToStage(page, 'The Day'); },
    title: null,
    // A checked row folds under "1 done", so the stage's own mark is the day sheet.
    rendered: (page) => page.getByRole('button', { name: 'Print the day sheet' }),
    save: async (page) => { await page.getByRole('button', { name: /^Emergency basics/ }).first().click(); },
    saved: (e) => Object.values(e.safetyChecked || {}).filter(Boolean).length === 1,
  },
  after: {
    // A past plan opens on After; the old stage is the gift log.
    plan: { date: dateIn(-2) },
    open: async (page) => { await goToStage(page, 'After'); },
    title: null,
    rendered: (page) => page.locator('[data-gift-log]'),
    save: async (page) => { await page.locator('[data-gift-log]').getByRole('button', { name: 'Mark thanked' }).first().click(); },
    saved: (e) => (e.guests || []).some((g) => g.thankYouSent),
  },
};

for (const vp of [[390, 844], [1194, 834]]) {
  for (const [key, p] of Object.entries(PARTS)) {
    test(`${vp[0]}: ?parts=old ${key} opens, renders, saves, and the save survives a reload`, async ({ page }) => {
      await boot(page, vp, plan(p.plan));
      // Opens and renders.
      await p.open(page);
      if (p.title) await opened(page, p.title);
      else await expect(p.rendered(page)).toBeVisible({ timeout: 15_000 });
      // Premise: not saved yet.
      expect(p.saved(await stored(page))).toBe(false);
      // Saves.
      await p.save(page);
      await expect.poll(async () => p.saved(await stored(page)), { timeout: 5000 }).toBe(true);
      // Reloads: the save is still there, and the part opens again.
      await page.reload();
      await settled(page);
      expect(p.saved(await stored(page))).toBe(true);
      await p.open(page);
      if (p.title) await opened(page, p.title);
      else await expect(p.rendered(page)).toBeVisible({ timeout: 15_000 });
    });
  }
}
