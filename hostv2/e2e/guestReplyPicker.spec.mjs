// ─── THE REPLY PICKER LIVES BESIDE THE ROW, NEVER IN PLACE OF IT ─────────────
// Board call, 2026-08-07. The old roster rendered
// `rsvpPickFor === i ? <picker> : <trigger>`: the picker REPLACED the control
// that opened it, so the value you came to change disappeared as you changed it,
// focus died with the unmounted trigger, and a ~26px tag became four chips that
// reflowed the row and every row under it mid-tap.
//
// Retargeted 12/4/2026 to the Guests kit (src/guestsKit/GuestsPage.jsx), the
// surface the new shell opens. There a guest row (`[data-guest]`) opens the
// guest: a bottom sheet on a phone, a pushed pane on a compact iPad, the detail
// pane on a split layout (src/guestsKit/layout.js). The reply picker is the
// guest's `Reply` group of four pressed-state buttons.
//
// What must stay true at every layout, none of it visible to a unit test:
//   1. no roster row holds a picker, and before a guest is opened there is
//      none at all (split shows its first guest's pane from the start, so it
//      has exactly one, in the pane);
//   2. opening a guest does not move any roster row (UX_05:174);
//   3. the four targets clear the 44px phone floor (UX_03), and exactly one is
//      the current reply, the one the row says.
// And setting a reply changes what that guest's row says while the picker stays
// open, so a mistap is correctable without reopening.
//
// The test owns its data: a named roster with every guest question answered,
// so the page is the roster and not a question card.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { layoutFor } from '../../src/guestsKit/layout.js';

const REPLY_TEXT = { Yes: 'Coming', Maybe: 'Maybe', No: 'Can’t make it', '': 'No reply' };
const GUESTS = [
  ['rp-1', 'Rosa Lane', 'Yes'], ['rp-2', 'Marcus Bell', 'Yes'], ['rp-3', 'Nia Bell', 'Yes'],
  ['rp-4', 'Dev Okafor', 'Maybe'], ['rp-5', 'Priya Shah', ''], ['rp-6', 'Ana Ruiz', 'No'],
].map(([id, name, rsvp]) => ({ id, name, rsvp }));
const EV = {
  id: 'reply-picker', name: 'Supper club', type: 'Dinner party', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10),
  vendors: [], budget: [], timeline: [], guests: GUESTS,
};
// The guest the tests open: in the Coming group, which they open first.
const OPEN = GUESTS[2];

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openSectionByName(page, 'Guests', { timeout: 5000, settle: 700 });
  const kit = page.locator('[data-guests-kit]');
  await expect(kit.locator('[data-question]'), 'every guest question is answered in the seed').toHaveCount(0);
  // The Coming group holds the guest under test; open it unless it already is.
  const coming = kit.locator('[data-group="yes"]');
  await expect(coming).toBeVisible();
  if (await coming.getAttribute('aria-expanded') !== 'true') await coming.click();
  await expect(kit.locator(`[data-guest="${OPEN.id}"]`)).toBeVisible();
  return kit;
};

const pickers = (kit) => kit.getByRole('group', { name: 'Reply', exact: true });
const rowValue = (kit, id) => kit.locator(`[data-guest="${id}"] .val`);

// MEASURE SHAPE, NOT POSITION (first cut failed at 860x430, where a scrolling
// container shifted every row by the same amount): heights and the gaps
// between consecutive rows are scroll-invariant, so a uniform shift passes and
// a real reflow fails.
const shape = (kit) => kit.locator('[data-names] [data-guest]').evaluateAll((els) => {
  const r = els.map((e) => e.getBoundingClientRect());
  return { heights: r.map((b) => Math.round(b.height)), gaps: r.slice(1).map((b, k) => Math.round(b.top - r[k].top)) };
});

test.describe('the guest reply picker', () => {
  test('is in no roster row, opening one guest moves no row, and its four targets clear 44px', async ({ page }) => {
    const kit = await boot(page);
    const layout = layoutFor(page.viewportSize().width);
    // The kit marks a tablet layout on its frame; a phone has none.
    if (layout === 'phone') await expect(kit.locator('.gsplit')).toHaveCount(0);
    else await expect(kit.locator('.gsplit').first()).toHaveAttribute('data-layout', layout);

    // 1. no row is its own picker; before a guest opens, the only picker is split's pane
    await expect(kit.locator('[data-names]').getByRole('group', { name: 'Reply', exact: true }), 'a roster row must not hold a reply picker').toHaveCount(0);
    await expect(pickers(kit), layout === 'split' ? 'split shows one guest from the start' : 'nothing to pick from until a guest is opened')
      .toHaveCount(layout === 'split' ? 1 : 0);

    const before = await shape(kit);
    expect(before.heights.length, 'the open group lists its guests').toBeGreaterThan(1);
    await kit.locator(`[data-guest="${OPEN.id}"]`).click();
    const picker = pickers(kit);
    await expect(picker, 'exactly one picker, for the guest just opened').toHaveCount(1);
    await expect(page.getByRole('heading', { name: OPEN.name, exact: true }).first()).toBeVisible();
    await page.waitForTimeout(250);

    // 2. every roster row keeps its height and spacing
    expect(await shape(kit), 'opening a guest must not reflow the roster').toEqual(before);

    // 3. four targets on the 44px floor, exactly one current, and it is what the row says
    const buttons = picker.getByRole('button');
    await expect(buttons, 'Coming / Maybe / Can’t make it / No reply').toHaveCount(4);
    for (const h of await buttons.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))) {
      expect(h, `reply target ${h}px is under the 44px phone floor`).toBeGreaterThanOrEqual(44);
    }
    const pressed = picker.locator('button[aria-pressed="true"]');
    await expect(pressed, 'exactly one reply is the current one').toHaveCount(1);
    await expect(pressed).toHaveText(REPLY_TEXT[OPEN.rsvp]);
    await expect(rowValue(kit, OPEN.id)).toHaveText(REPLY_TEXT[OPEN.rsvp]);
  });

  test('setting a reply changes what that guest’s row says and keeps the picker open', async ({ page }) => {
    const kit = await boot(page);
    await kit.locator(`[data-guest="${OPEN.id}"]`).click();
    const picker = pickers(kit);
    await expect(picker).toHaveCount(1);

    // a value that is not the current one, so the assertion is a real change
    const want = REPLY_TEXT.Maybe;
    await picker.getByRole('button', { name: want, exact: true }).click();

    // the picker stays open on the same guest, now on the new reply
    await expect(picker).toHaveCount(1);
    await expect(picker.locator('button[aria-pressed="true"]')).toHaveText(want);
    await expect(page.getByRole('heading', { name: OPEN.name, exact: true }).first()).toBeVisible();

    // the row says it. It now sits under Maybe; to see that group, leave the
    // guest the way this layout leaves it (split keeps the list beside it).
    const layout = layoutFor(page.viewportSize().width);
    if (layout === 'compact') await kit.getByRole('button', { name: 'Back to Guests' }).click();
    if (layout === 'phone') await page.keyboard.press('Escape');
    const maybe = kit.locator('[data-group="maybe"]');
    if (await maybe.getAttribute('aria-expanded') !== 'true') await maybe.click();
    await expect(rowValue(kit, OPEN.id)).toHaveText(want);
  });
});
