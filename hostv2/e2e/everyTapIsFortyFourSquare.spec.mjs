// ─── EVERY TAP IS 44 BY 44, ON TABLETS TOO (design audit 2 #5, batch 4) ─────
//
// Owner ruling 11/20/2026 (doctrine 02, ruling 3; UX_03 rule 2): touch targets
// are 44x44 on BOTH axes. One exemption: an inline text link within a sentence
// with no other tappable target within 24px of it.
//
// The audit (round 2, T3) measured tablets WORSE than the phone: 35 controls
// under 44 per tablet size against 24 at 390. The phone-only rules that floor
// them never reached the tablet. Measured there, on the surfaces it named:
//   - the headcount chips "6 / 8 / 12 / 20" (board and Calls to make), 34.8 wide;
//   - "+ Add a day" 32 tall, and the Space section's lines 33 tall;
//   - Who sits where's rows at 43; the invite's Privacy / Terms / Refunds at 17.
//
// It PROBES with elementFromPoint, outward from each control's center on both
// axes, as nothingPressableIsUnderTheFloor does on one: an expander that a
// parent clips computes as 44 and taps as nothing. Touch projects only, and
// with touch on, so the (hover:none) rules apply as on a real iPad.
import { test, expect, settled, sheetSettled, openSectionByName, dateIn, goToStage, openEventsSheet, openVendorCards } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { underFloor } from './floorProbes.mjs';
import { OVER_PLAN } from './overBudgetPlan.mjs';
import { seedConflicted } from './conflictedPlan.mjs';

// THE OLD GUESTS SHEET (G2c-2c, 11/28/2026): this spec drives the old Guests
// sheet. The shared kit is now the default Guests door (its own specs cover the
// same features); ?guests=old keeps the old sheet for one release, and this
// spec with it, until the old sheet retires.
test.use({ guestsOld: true });

const TOUCH = /mobile|landscape|tablet/;
test.use({ hasTouch: true });

const FLOOR = 44;
const EVENT = {
  id: 'tap-44', name: 'Maya’s 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venue: 'The Ironwood Room', venueAddress: '41 Market St, Annapolis, MD', rsvpCode: 'tap-44-code',
  guestMode: 'list', guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Riley Park', rsvp: 'Yes' },
    { id: 'g3', name: 'Morgan Diaz', rsvp: 'Yes' },
  ],
  vendors: [], budget: [], timeline: [],
};

// No headcount yet: the board asks "how many?" with the 6 / 8 / 12 / 20 chips.
const NO_COUNT = { id: 'tap-44-count', name: 'Maya’s 40th', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(30), guests: [], vendors: [], budget: [], timeline: [] };

const boot = async (page, url = '?elegant=1', event = EVENT) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, event);
  await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.goto(url);
};

// The probe (every pressable control inside `root` whose probed hit area is
// under the floor on either axis, minus the one exemption) lives in
// floorProbes.mjs now, shared with the every-sheet sweep (cohesion batch B).

// UPDATED 12/28/2026 (owner approved): Space & seats is now Gear and Helpers, each its own screen (no sheet).
const OWN_VIEW = { Gear: '[data-view="space"]', Helpers: '[data-view="helpers"]' };
const SECTIONS = ['Calls to make', 'Gear', 'Helpers', 'Who sits where'];

test('the board, and the sections the audit measured, have no tap under 44x44', async ({ page }, info) => {
  test.skip(!TOUCH.test(info.project.name), 'the 44x44 floor is a touch rule (UX_03 rule 2)');
  test.setTimeout(120_000);
  await boot(page);
  await settled(page);
  const found = [];
  const board = await page.evaluate(underFloor, ['.app', FLOOR]);
  found.push(...board.map((s) => `board: ${s}`));
  for (const name of SECTIONS) {
    await openSectionByName(page, name, { settle: 600 });
    if (OWN_VIEW[name]) await page.locator(OWN_VIEW[name]).waitFor({ state: 'visible' });
    else await sheetSettled(page);
    const r = await page.evaluate(underFloor, [OWN_VIEW[name] || '.sheet', FLOOR]);
    found.push(...r.map((s) => `${name}: ${s}`));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
  }
  expect(found).toEqual([]);
});

test('the headcount ask has no tap under 44x44', async ({ page }, info) => {
  test.skip(!TOUCH.test(info.project.name), 'the 44x44 floor is a touch rule (UX_03 rule 2)');
  await boot(page, '?elegant=1', NO_COUNT);
  await settled(page);
  const chips = await page.locator('.app .chip').count();
  expect(chips, 'premise: the board asks for the headcount with chips').toBeGreaterThan(2);
  expect(await page.evaluate(underFloor, ['.app', FLOOR])).toEqual([]);
});

test('the guest invite has no tap under 44x44', async ({ page }, info) => {
  test.skip(!TOUCH.test(info.project.name), 'the 44x44 floor is a touch rule (UX_03 rule 2)');
  await boot(page, '?rsvp=' + EVENT.rsvpCode);
  await expect(page.locator('.inv2-sheet').first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2600);   // past the entrance animation
  expect(await page.evaluate(underFloor, ['.inv2', FLOOR])).toEqual([]);
});

// ─── AUDIT 2, LANE F, P1-4 AND P1-5 (11/22/2026) ────────────────────────────
// Each control below measured under 44 on every touch device the audit ran:
// the Guests filter chips 32 tall (their own min-height:32px outranked the
// chip floor) and the "Find someone" field 40; "Delete [event]" 92x15; the
// pass chip 27; After's money rows 20 (an inline padding:0); The Day's "Menu"
// 38; the vendors bar 39; the pass sheet's support address 18 with a button
// inside 24px; the reveal's "Your original description" 15. Judged one by one
// with `only`, and each must exist (a control that vanished is not a pass).
// thePassIsOnTheBoard's event: a destination that takes the pass.
const PASS_EV = { id: 'cust-board-pass', name: 'Lake House Weekend', type: 'Birthday Party', date: dateIn(60),
  guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [],
  isDestination: true, passRequired: true, passReasons: ['destination'] };
const TRIP = {
  id: 'tap-44-trip', name: 'Girls Trip to Nashville', type: 'Group Trip', createdAt: '2026-11-01',
  date: dateIn(40), endDate: dateIn(43), guestEstimate: 8, guestMode: 'list', guestCountSource: 'host',
  isDestination: true, passRequired: true, passReasons: ['destination', 'multi-day'], costSharing: { mode: 'self-pay' },
  venueCity: 'Nashville, TN', hostName: 'Casey Morgan',
  guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Sam Lee', rsvp: 'Maybe' }],
  vendors: [], budget: [], timeline: [],
};
const judge = async (page, root, only) => {
  const n = await page.evaluate(([r, o]) => { const el = [...document.querySelectorAll(r)].pop() || document.body; return el.querySelectorAll(o).length; }, [root, only]);
  expect(n, `premise: ${only} is on screen`).toBeGreaterThan(0);
  return page.evaluate(underFloor, [root, FLOOR, only]);
};
// Through the shared doors (the phone has no ☰ since owner ruling 1,
// 11/23/2026): a phase through the pill or the menu, This event through the title.
const viaMenu = async (page, label) => {
  if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  if (label === 'This event') await openEventsSheet(page);
  else await goToStage(page, label);
  await page.waitForTimeout(1200);
};

test.describe('the controls audit 2 measured under 44 (390, touch)', () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'pinned to the 390 phone the audit measured');
    await page.setViewportSize({ width: 390, height: 844 });
  });

  // The pass chip and its sheet show only where billing is live: the passgate
  // bundle, with the capability mocked (thePassIsOnTheBoard's harness).
  test('billing live: the pass chip and its sheet\'s support address', async ({ page }) => {
    const API = 'https://passgate-mock.invalid';
    await page.route(API + '/**', (route) => route.fulfill({ status: 200, json: {} }));
    await page.route(API + '/api/capabilities', (route) => route.fulfill({ status: 200, json: { stripe_configured: true, stripe_can_honour_purchases: true } }));
    await page.route(API + '/api/stripe/pass**', (route) => route.fulfill({ status: 200, json: { event_id: PASS_EV.id, held: false } }));
    await boot(page, previewUrl(Number(process.env.PW_PASSGATE_PORT || 5266)) + '?elegant=1', PASS_EV);
    await settled(page);
    await page.locator('.pass-status-needed').first().waitFor({ timeout: 15_000 });
    const found = [];
    found.push(...await judge(page, '.app', '.pass-status-needed'));
    await page.locator('.pass-status-needed').first().click();
    await sheetSettled(page);
    found.push(...await judge(page, '.sheet', 'a[data-contact="email"]'));
    // and the link's grown hit area took none from the controls around it
    found.push(...await page.evaluate(underFloor, ['.sheet', FLOOR]));
    expect(found).toEqual([]);
  });

  test('a trip: Delete on This event', async ({ page }) => {
    await boot(page, '?elegant=1', TRIP);
    await settled(page);
    const found = [];
    await viaMenu(page, 'This event');
    found.push(...await judge(page, '.sheet', '.delrow'));
    expect(found).toEqual([]);
  });

  // The vendors conflict bar, on the CONFLICTED plan (owner 12/26/2026, ruling 4): Wanda's sample has had no vendor conflict since
  // d820a0c20 filed its two signed contracts, so there is no bar on it to measure.
  test('the vendors conflict bar, on a plan with two conflicts', async ({ page }) => {
    await seedConflicted(page);
    await page.goto('?elegant=1');
    await settled(page);
    // People you're hiring is a part page (the default since 12/1/2026); the
    // conflict bar is on its cards, ⋯ "Everyone, card by card" (openVendorCards).
    await openSectionByName(page, 'People you’re hiring', { settle: 800 });
    await openVendorCards(page);
    await sheetSettled(page);
    expect(await judge(page, '.sheet', '.conflictbar')).toEqual([]);
  });

  test('Wanda: the Guests chips and field, The Day\'s Menu, After\'s money rows', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('?elegant=1');
    await settled(page);
    const found = [];
    await openSectionByName(page, 'Guests', { settle: 800 });
    await sheetSettled(page);
    found.push(...await judge(page, '.sheet', '.rtool-lens .chip, .rtool-q'));
    await viaMenu(page, 'The Day');
    // The Day's way off the screen: its ☰ "Menu" until owner ruling 4
    // (11/23/2026), the pill's buttons after, and on the new shell (the default
    // since 12/1/2026) its tab bar.
    found.push(...await judge(page, '.stagewrap', '.day-sec > .ev-eyebrow, [data-tt-bar] button, [data-shell-tabs] button'));
    // After's money rows as button.line are the old After stage's (#417), so
    // this step is pinned to ?parts=old. The new After page's own controls are
    // held by "Wanda, new path: After's own controls", below.
    await page.goto('?elegant=1&parts=old');
    await settled(page);
    await viaMenu(page, 'After');
    found.push(...await judge(page, '.app', 'button.line'));
    expect(found).toEqual([]);
  });

  // The new-path counterpart of the pinned After step above (#417): After is a
  // path since the flip (afterIsAPath), and every control on its page, the
  // money rows, the steps, the fold and the one bottom button, meets the floor.
  test('Wanda, new path: After\'s own controls', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'ev-x-wanda');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('?elegant=1');
    await settled(page);
    await viaMenu(page, 'After');
    await expect(page.locator('[data-after-page]')).toBeVisible({ timeout: 15_000 });
    expect(await judge(page, '[data-after-page]', 'button, a[href], summary, [role="button"], input, select')).toEqual([]);
  });

  test('the reveal: "Your original description"', async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); });
    await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
    await page.goto('?elegant=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click({ timeout: 30_000 });
    await page.getByText(/what are we planning/i).first().waitFor({ timeout: 20_000 });
    await page.getByPlaceholder(/crab feast/i).first().fill('Backyard crab feast for 20 people on Saturday');
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await page.getByRole('button', { name: /^Open your plan$|^Keep this plan$/ }).waitFor({ timeout: 30_000 });
    await page.waitForTimeout(6000);
    expect(await judge(page, '.reveal-stage', 'details.grounding > summary')).toEqual([]);
  });
});

// ─── AN iPAD KEEPS THE FLOOR WITH A TRACKPAD ATTACHED (live check, 12/5/2026) ─
// On v2026.12.04.13 at 1194x834, "Change the budget" (beside "Trim the shopping
// list" on the over-budget panel) and the next-step card's "Mark done" measured
// 32 tall. Both are `.mini`, and the floor above holds them at 46 wherever the
// PRIMARY pointer is coarse: every touch project here, Chromium and WebKit
// alike, measures 46. What it never reached is an iPad whose primary pointer
// is fine: iPadOS reports `pointer: fine` and `hover: hover` once a trackpad or
// Magic Keyboard is attached, while the touchscreen stays (`any-pointer:
// coarse`). A desktop mouse has no coarse pointer at all, so it stays compact.
// UX_13 §3: with a pointer on a tablet, "targets stay 44 tall, as on touch."
// No Playwright option emulates that iPad, so its own browser does, through
// Blink's pointer settings (fine primary, coarse and fine available; hover
// primary). The touch iPad runs beside it with isMobile and hasTouch, so both
// halves of an iPad are held at its two landscape sizes. Made-up plans only.

const IPAD_TRACKPAD = '--blink-settings=primaryPointerType=4,availablePointerTypes=6,primaryHoverType=2,availableHoverTypes=3';
const LATE_STEP = {
  id: 'tap-44-late', name: 'The Hendersons’ Game Night', type: 'Game Night', date: dateIn(4),
  createdAt: new Date(Date.now() - 6 * 864e5).toISOString(),
  venue: 'Home', venueKind: 'home', venueConfirmed: true, venueCity: 'Baltimore', venueState: 'MD', venueAddress: '42 Elm Ct, Baltimore, MD 21201', startTime: '19:00', startTimeSource: 'host',
  guestMode: 'count', guestEstimate: 8, guestCountSource: 'host', vendors: [], guests: [], dietaryNoted: true, allergiesNoted: true,
  foodChoices: { game_type: 'Board games', food_model: 'Host provides snacks', drinks: 'Beer/wine/soda only', sourcing: 'cook' },
  totalBudget: 400, budget: [], rainPlan: 'Indoors',
  timeline: [{ id: 'tap-44-late-t_invite', task: 'Send the invite with date, time, and a one-line "what we are playing"', leadDays: -7, week: '1 week out', done: false, owner: '', category: 'planning', phase: 'guest' }],
};
const IPADS = [{ width: 1194, height: 834 }, { width: 1024, height: 768 }];
const POINTERS = {
  touch: { args: [], ctx: { isMobile: true, hasTouch: true }, media: '(pointer: coarse)' },
  trackpad: { args: [IPAD_TRACKPAD], ctx: { hasTouch: false }, media: '(pointer: fine) and (hover: hover) and (any-pointer: coarse)' },
};

for (const [pointer, how] of Object.entries(POINTERS)) {
  test(`an iPad with ${pointer === 'touch' ? 'touch' : 'a trackpad attached'}: the over-budget panel and the next-step card have no tap under 44x44`, async ({ playwright, baseURL }, info) => {
    test.skip(info.project.name !== 'tablet', 'opens its own iPad contexts; runs once, on the tablet project');
    test.setTimeout(150_000);
    const browser = await playwright.chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: how.args });
    const found = [];
    try {
      for (const viewport of IPADS) {
        for (const [ev, judgeOnly, label] of [[OVER_PLAN, '[data-bop-change]', 'over budget'], [LATE_STEP, '[data-mark-step-done]', 'a late step']]) {
          const ctx = await browser.newContext({ ...how.ctx, viewport, baseURL });
          const page = await ctx.newPage();
          await page.route('https://e2e-mock.invalid/**', (route) => route.fulfill({ status: 404, json: { detail: 'not found' } }));
          await page.addInitScript((e) => {
            if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
            localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
            localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
          }, ev);
          await page.goto('?elegant=1');
          await settled(page);
          expect(await page.evaluate((m) => matchMedia(m).matches, how.media), `premise: ${pointer} is ${how.media}`).toBe(true);
          // The control the live check measured must be on screen (a control that vanished is not a pass).
          await expect(page.locator(judgeOnly).first(), `premise: ${label} shows ${judgeOnly}`).toBeVisible({ timeout: 15_000 });
          const where = `${viewport.width}x${viewport.height} ${label}`;
          found.push(...(await page.evaluate(underFloor, ['.app', FLOOR])).map((s) => `${where}: ${s}`));
          // And its own box, as the live check measured it and as the floor above
          // sets it (the real height, not an ::after expander a neighbor can cover).
          const box = await page.locator(judgeOnly).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), t: e.innerText.trim() }; });
          if (box.h < FLOOR) found.push(`${where}: "${box.t}" box ${box.h} tall`);
          await ctx.close();
        }
      }
    } finally { await browser.close(); }
    expect(found).toEqual([]);
  });
}
