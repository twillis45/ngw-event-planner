// ─── GUARD THE SPEND, NOT THE STATUS (board ruling 2026-08-14) ───────────────
//
// docs/audits/2026-08-14_VENUE_READER_BOARD_RULING.md
//
// The operations seat named both the defect and the place to fix it: "the
// warning belongs where the money leaves, not on a status pill 400 pixels
// away." The Grandmother seat is why it matters — shown a screen that said
// "3 of 6 handled" and a button telling her to sort where everyone stays, she
// said she would book twenty-four rooms, and if the party landed forty minutes
// away: "I'd shut the laptop and I would not open it again."
//
// So this is not an interstitial the host clicks past once. It renders inside
// the cockpit, above the fold, for the whole booking — and it disappears the
// moment the venue is named, because a warning that outlives its condition is
// the next thing a host learns to ignore.
//
// BOTH DIRECTIONS ARE THE CONTRACT. A guard that always shows is noise; a guard
// that never shows is nothing. The pair is what makes it a gate.
import { test, expect } from './fixtures.mjs';

const BASE = {
  type: 'Birthday', name: "Mom's 70th", isDestination: true,
  venueCity: 'Santa Fe', venueState: 'NM',
  date: '2027-06-20', endDate: '2027-06-24',
  guestMode: 'count', guestEstimate: 24, guestCount: 24, totalBudget: 9000,
  budget: [], guests: [], vendors: [], timeline: [],
};

const TOWN_ONLY = { ...BASE, id: 'E2E_guard_town' };
const NAMED = { ...BASE, id: 'E2E_guard_named', venue: 'The Lodge at Santa Fe' };

const boot = async (page, ev) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('./?demo=lodging');
  await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20_000 });
};

test.describe('the lodging spend guard', () => {
  test('an unsigned venue warns IN the cockpit, above the fold', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await boot(page, TOWN_ONLY);

    const guard = page.locator('.lc-venuegap');
    await expect(guard).toBeVisible();
    // Above the fold is part of the promise: a warning below the buying
    // controls is a warning the host meets after the money has gone.
    await expect(guard).toBeInViewport();

    const text = (await guard.innerText()).replace(/\s+/g, ' ');
    // The three things the pros insisted the copy carry: the gap, the money
    // consequence, and the CHEAPER ORDER — a hold is not a booking, and the
    // product had no vocabulary for the difference.
    expect(text).toMatch(/venue address isn’t set yet/i);
    expect(text).toMatch(/refundable/i);
    expect(text).toMatch(/hold/i);

    // ── ABOVE THE BUYING CONTROLS, WHICH IS WHAT THE RULING SAID ─────────
    // This asserted `guard.y < h1.y` until 2026-09-27, when the host moved
    // the hero to lead the stage — UX_04 gives every view one dominant
    // element, and opening on a caution made the second-most-important thing
    // the first thing read.
    //
    // The assertion is loosened against the HEADLINE and tightened against
    // the thing that actually spends money. This test's own rationale, three
    // lines up, is "a warning below the buying controls is a warning the host
    // meets after the money has gone" — and the buying controls are the
    // DOORS, not the h1. A guard under the headline and above the doors
    // honours that in full; the old assertion was stricter than the reason
    // given for it, and the hero ruling exposed the gap.
    const gy = (await guard.boundingBox()).y;
    const doorsY = (await page.locator('.lc-doors, .lc-door').first().boundingBox()).y;
    expect(gy).toBeLessThan(doorsY);

    // The act is named — never "Go" / "View" / "Do this" (CTA doctrine).
    const cta = guard.locator('button');
    await expect(cta).toHaveText(/Add the venue address/i);
  });

  test('the CTA opens the venue field in place: same page, focus and the halo on the field', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await boot(page, TOWN_ONLY);
    // L6 (lodging audit 2026-12-14, dead-ends F4): it used to reload the whole page onto Next step. No reload now:
    // a marker set before the press survives it, the address does not change, and no splash plays.
    await page.evaluate(() => { window.__noReload = 'still here'; });
    const before = page.url();
    await page.locator('.lc-venuegap button').click();
    const field = page.locator('#lc-venue[data-venue-field]');
    await expect(field).toBeVisible();
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('data-landed', '');
    expect(await page.evaluate(() => window.__noReload)).toBe('still here');
    expect(page.url()).toBe(before);
    expect(await page.locator('.splash').count()).toBe(0);
    // and saving it names the venue, which takes the guard away
    await field.fill('The Lodge at Santa Fe');
    await page.getByRole('button', { name: 'Save the venue' }).click();
    await expect(page.locator('.lc-venuegap')).toHaveCount(0);
  });

  test('a named venue raises no guard at all', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await boot(page, NAMED);
    // `toHaveCount(0)` rather than `not.toBeVisible()`: the promise is that the
    // element is not rendered, and a hidden node would satisfy the weaker form.
    await expect(page.locator('.lc-venuegap')).toHaveCount(0);
  });

  test('it holds on a phone, where the cockpit is the whole screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await boot(page, TOWN_ONLY);
    const guard = page.locator('.lc-venuegap');
    await expect(guard).toBeVisible();
    await expect(guard).toBeInViewport();
  });
});
