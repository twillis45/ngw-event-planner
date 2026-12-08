// ─── A DISCLOSURE KEEPS ITS FOCUS (coordinator, 12/3/2026; W8 VoiceOver, Stage 9)
//
// The People zone's "Why this number" disclosure was built from components made
// inside render (AttendanceDecision's More, StillUnknown's Row). Every toggle
// re-rendered the zone with new component types, so React remounted the button
// she had just pressed: focus fell to the page and a screen reader lost its place
// (the same defect as After's gift amount, 48af96e40). This drives it the way a
// keyboard user does: Tab to the disclosure, Enter, and focus must stay on it,
// with its content shown. Made-up plan, read from this browser only.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

// The People zone is on the old Guests sheet behind ?people=1
// (thePeopleZoneTellsTheTruth), the surface this component renders in.
test.use({ guestsOld: true });

const EV = {
  id: 'e2e-focus', name: 'The Cookout', type: 'Cookout', date: dateIn(45),
  venueCity: 'Annapolis', state: 'MD', totalBudget: 4000, budget: [], vendors: [], guests: [],
  guestMode: 'count', guestEstimate: 40, guestCountSource: 'playbook-typical',
};

test('"Why this number" keeps keyboard focus when it opens', async ({ page }) => {
  await page.addInitScript((e) => {
    if (!localStorage.getItem('ngw-hostv2-custom-events')) localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1&people=1');
  await settled(page);
  await openSectionByName(page, PART_NAME.guests, { settle: 600 });
  const more = page.locator('.sheet').getByRole('button', { name: 'Why this number' });
  // Premise: the disclosure is on screen and closed.
  await expect(more).toBeVisible();
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  // Reach it by keyboard: focus the button before it, then Tab, as she would.
  await more.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  expect(await more.evaluate((n) => n === document.activeElement)).toBe(true);
  await page.keyboard.press('Enter');

  // It opened, and the button she pressed still holds focus.
  const after = page.locator('.sheet').getByRole('button', { name: 'Less' });
  await expect(after).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.sheet')).toContainText(/stays out of anything we send/i);
  const focused = await page.evaluate(() => {
    const a = document.activeElement;
    return { tag: a && a.tagName, text: a && (a.innerText || '').trim(), expanded: a && a.getAttribute('aria-expanded') };
  });
  expect(focused).toEqual({ tag: 'BUTTON', text: 'Less', expanded: 'true' });

  // And closing it from the keyboard keeps focus too.
  await page.keyboard.press('Enter');
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  expect(await more.evaluate((n) => n === document.activeElement)).toBe(true);
});
