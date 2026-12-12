import { test, expect, settled, openSectionByName } from './fixtures.mjs';

// ─── FLIGHTS TO COMPARE (the lodging shortlist, for flights) ────────────────
// On Getting here: paste a Google Flights search, the app keeps what the LINK
// states (from, to, dates) and nothing else; price, airline and stops are the
// host's to type and read "Not tracked yet" until then. The host compares side
// by side, marks one the pick, and the pick moves money into the plan. Driven
// in the depth look (?neu=1) at the phone and desktop sizes, for a group trip
// (8) and a plan for two. Its own viewports, 390x844 and 1194x834.
const SAMPLE = 'https://www.google.com/travel/flights?q=Flights+from+BWI+to+Cancun+on+2027-01-15+returning+2027-01-20&sei=uB4da6n9CZOv4O0P76nKqAs&sgst=1797070520_AeR99zlA6GzTzGM0gbeI1v_wtumwk2bg58TyA5brgR8cg6QZbg';
const SECOND = 'https://www.google.com/travel/flights?q=Flights+from+IAD+to+Cancun+on+2027-01-16+returning+2027-01-21';
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1194, height: 834 }];
const savedEvent = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));

const openAir = async (page, sentence) => {
  await page.clock.setFixedTime(new Date('2026-11-19T12:00:00'));
  // The depth look's calm entry covers a plan once a session; it is not what this drives.
  await page.addInitScript(() => { try { sessionStorage.setItem('ngw-neu-calm-seen', '1'); } catch { /* none */ } });
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(sentence);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
  await page.getByRole('button', { name: /^Open your plan$/ }).click();
  await settled(page);
  await openSectionByName(page, 'Getting here');
  await expect(page.getByRole('heading', { name: 'Flights to compare' })).toBeVisible();
};

const paste = async (page, url) => {
  await page.locator('#flight-paste').fill(url);
  await page.locator('[data-flight-add]').click();
};

for (const vp of VIEWPORTS) {
  test.describe(`${vp.width}px, a group trip of 8`, () => {
    test('paste, type what the link cannot say, compare, pick, and the plan carries it', async ({ page }) => {
      await page.setViewportSize(vp);
      await openAir(page, 'Girls trip to Nashville March 6–9 for 8');
      await expect(page.locator('[data-neu]').first()).toBeAttached();
      await expect(page.locator('[data-flight-empty]')).toBeVisible();
      await expect(page.locator('[data-flight-travelers]')).toContainText('8 travelers, from your plan');

      // A link that is not a flight search is refused in words, and adds nothing.
      await paste(page, 'https://www.airbnb.com/rooms/20421338');
      await expect(page.getByRole('alert').filter({ hasText: /not a flight search/i })).toBeVisible();
      await expect(page.locator('[data-flight-option]')).toHaveCount(0);

      // The owner's link: only what it states.
      await paste(page, SAMPLE);
      const one = page.locator('[data-flight-option]').first();
      await expect(one.locator('.neu-fl-title')).toHaveText('BWI to Cancun');
      await expect(one).toContainText('Leaves Jan 15, 2027');
      await expect(one).toContainText('Returns Jan 20, 2027');
      await expect(one.getByLabel('BWI to Cancun price per person')).toHaveValue('');
      await expect(one.getByLabel('BWI to Cancun airline')).toHaveValue('');
      await expect(one.locator('[data-flight-total]')).toHaveText('Total: Not tracked yet');
      const open = one.locator('[data-flight-open]');
      await expect(open).toHaveAttribute('href', SAMPLE);
      await expect(open).toHaveAttribute('target', '_blank');
      await expect(open).toHaveAttribute('rel', /noopener/);
      // The same link twice is one option.
      await paste(page, SAMPLE);
      await expect(page.getByRole('alert').filter({ hasText: /already on your list/i })).toBeVisible();
      await expect(page.locator('[data-flight-option]')).toHaveCount(1);

      // One price is not a comparison: nothing is flagged cheapest.
      await one.getByLabel('BWI to Cancun price per person').fill('500');
      await one.getByLabel('BWI to Cancun airline').fill('Southwest');
      await one.getByLabel('BWI to Cancun stops').selectOption('0');
      await one.getByLabel('BWI to Cancun airline').blur();
      await expect(page.locator('[data-flight-cheapest]')).toHaveCount(0);
      await expect(one.locator('[data-flight-total]')).toContainText('$4,000');

      await paste(page, SECOND);
      const two = page.locator('[data-flight-option]').nth(1);
      await two.getByLabel('IAD to Cancun price per person').fill('420');
      await two.getByLabel('IAD to Cancun airline').focus();
      await expect(page.locator('[data-flight-cheapest]')).toHaveCount(1);
      await expect(two.locator('[data-flight-cheapest]')).toBeVisible();
      await expect(two.locator('[data-flight-total]')).toContainText('$3,360');
      await expect(page.locator('[data-flight-compare]')).toContainText('Southwest');
      await expect(page.locator('[data-flight-compare]')).toContainText('Not tracked yet');

      // Airports worth flying into: the Washington area from BWI; Cancun is not in our list.
      const ap = page.locator('[data-flight-airports]');
      await expect(ap.getByRole('heading', { name: 'Airports worth flying into' })).toBeVisible();
      await expect(ap).toContainText('IAD');
      await expect(ap).toContainText('DCA');
      await expect(page.locator('[data-flight-airports-unknown]')).toContainText('Cancun is not in our airport list yet');

      // The pick is a plan, not a booking, and it reaches the plan's money.
      await one.locator('[data-flight-pick]').click();
      await expect(one.locator('[data-flight-picked]')).toHaveText('Your pick, not booked');
      await expect(page.locator('[data-flight-money]')).toContainText('$4,000');
      const ev = await savedEvent(page);
      expect(ev.flightOptions.filter((o) => o.status === 'chosen').map((o) => o.pricePerPerson)).toEqual([500]);

      // Measured, not looked at: nothing runs off the screen, and the cards are raised.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const overflow = await page.evaluate(() => [...document.querySelectorAll('[data-flights] *')]
        .filter((el) => el.closest('.neu-fl-scroll') == null && el.getBoundingClientRect().right > innerWidth + 1).length);
      expect(overflow).toBe(0);
      expect(await one.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe('none');

      // Removing is reversible by Undo and leaves the other option.
      await two.locator('[data-flight-remove]').click();
      await expect(page.locator('[data-flight-option]')).toHaveCount(1);
    });
  });

  test.describe(`${vp.width}px, a plan for two`, () => {
    test('two travelers, the total is price x 2, a typed count overrides', async ({ page }) => {
      await page.setViewportSize(vp);
      await openAir(page, 'Anniversary trip to Nashville March 6–9 for 2');
      await expect(page.locator('[data-flight-travelers]')).toContainText('The two of you');
      await paste(page, SAMPLE);
      const one = page.locator('[data-flight-option]').first();
      await one.getByLabel('BWI to Cancun price per person').fill('480');
      await one.getByLabel('BWI to Cancun airline').focus();
      await expect(one.locator('[data-flight-total]')).toContainText('$960 for 2 travelers');
      await page.locator('#flight-travelers').fill('3');
      await page.locator('#flight-travelers').blur();
      await expect(one.locator('[data-flight-total]')).toContainText('$1,440 for 3 travelers');
    });
  });
}
