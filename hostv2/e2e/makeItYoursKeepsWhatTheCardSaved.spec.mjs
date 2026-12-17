// ─── ONE FIELD, ONE WRITER: A FORM SAVE WRITES ONLY WHAT THE HOST CHANGED ────
// (walkthrough #347, DATA LOSS; plan P0-1.) Two surfaces write the same heart
// fields: the Start to finish card (one answer at a time) and the "What matters
// most about this one?" form (all five). The form kept the copy of the event it
// was opened on, so an answer the card saved in between was overwritten by the
// form's stale empty box the next time she tapped Save it. A form now writes
// only the boxes she changed, and the boxes it shows are the event's words.
// Real pointer taps at 390; made-up plan.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const PLAN = {
  id: 'mk-keep', createdAt: '2026-11-20', date: dateIn(40), guestCount: 40, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [], guests: [],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  name: 'Dana’s send-off', type: 'Retirement Party',
  honoree: 'Dana Reyes', meaning_why: 'Twenty-two years teaching fourth grade at Maple Street',
};
// Settling a section moves her on, so the second test leaves the why unanswered and the section open.
const PLAN_OPEN = { ...PLAN, id: 'mk-keep-open', meaning_why: undefined, honoree_story: 'Twenty-two years at Maple Street' };
const MOMENT = 'The midnight countdown, with a toast at the stroke of twelve';
// P01_SHOTS=dir writes the screens a person would look at; unset, the spec writes nothing.
const shot = async (page, name) => { if (process.env.P01_SHOTS) await page.screenshot({ path: `${process.env.P01_SHOTS}/${name}.png` }); };
const SAVED = 'Saved. Your plan keeps this front and center.';

const boot = async (page, plan = PLAN) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new');
  await settled(page);
  await openSectionByName(page, 'Make it yours', { settle: 900 });
  const kit = page.locator('[data-parts-kit="meaning"]');
  await expect(kit).toBeVisible();
  return kit;
};
const stored = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {}));
const sheet = (page) => page.locator('.sheet[role="dialog"]').last();
const openForm = async (page, kit) => {
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await kit.locator('[data-path] [data-step="why"]').click();
  await expect(page.locator('#sheet-title')).toHaveText('Make it yours');
  await expect(sheet(page).locator('#mean-feeling_words')).toBeVisible();
};
const closeForm = async (page) => {
  await sheet(page).locator('button[aria-label="Back"], .sheet-done').first().click();
  await expect(page.locator('#sheet-title')).toHaveCount(0);
};

test('a moment answered on the card survives the form it was not typed in', async ({ page }) => {
  test.setTimeout(90_000);
  const kit = await boot(page);
  // The form is opened once and put down, as she does to look at what it holds.
  await openForm(page, kit);
  await closeForm(page);
  // Then the card takes the moment.
  const ask = kit.locator('[data-heart-ask]');
  await expect(ask).toHaveAttribute('data-heart-ask', 'must_have_moment');
  await ask.locator('textarea').fill(MOMENT);
  await kit.locator('[data-part-action]').click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  expect((await stored(page)).must_have_moment).toBe(MOMENT);
  await shot(page, '1-card-saved-moment');
  // The form is opened again and she changes one other box. Its moment box shows what the card saved.
  await openForm(page, kit);
  await expect(sheet(page).locator('#mean-must_have_moment')).toHaveValue(MOMENT);
  await shot(page, '2-form-shows-the-moment');
  await sheet(page).locator('#mean-feeling_words').fill('Warm, loud and unhurried');
  await sheet(page).getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  const ev = await stored(page);
  expect(ev.feeling_words).toBe('Warm, loud and unhurried');
  expect(ev.must_have_moment).toBe(MOMENT);
  expect(ev.meaning_why).toBe(PLAN.meaning_why);
  await shot(page, '3-after-form-save');
});

test('a box she empties on purpose is cleared, and only that box', async ({ page }) => {
  test.setTimeout(90_000);
  const kit = await boot(page, PLAN_OPEN);
  await openForm(page, kit);
  await sheet(page).locator('#mean-must_have_moment').fill(MOMENT);
  await sheet(page).getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  expect((await stored(page)).must_have_moment).toBe(MOMENT);
  // Reverse order: the form saved the moment (Save it puts her back on the plan); now she empties the story on purpose.
  await openSectionByName(page, 'Make it yours', { settle: 900 });
  await openForm(page, kit);
  await expect(sheet(page).locator('#mean-must_have_moment')).toHaveValue(MOMENT);
  await sheet(page).locator('#mean-honoree_story').fill('');
  await sheet(page).getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  const ev = await stored(page);
  expect(ev.honoree_story || '').toBe('');
  expect(ev.must_have_moment).toBe(MOMENT);
  expect(ev.honoree).toBe('Dana Reyes');
});

// THE OTHER DOOR (P0-1 neighbor check): the jump menu opens the same sheet without
// going through openMeaning, so edits left over from an earlier open were never cleared.
// She typed a moment, put the form down; the card then took a different moment; the form
// reopened from the jump menu must show the card's words, and Save must not write the old ones back.
const DRAFT = 'A slideshow nobody asked for';
const openFormThroughTheJumpMenu = async (page) => {
  await page.keyboard.press('Control+k');
  await expect(page.locator('.palette .palette-input')).toBeFocused();
  await page.keyboard.type('Make it yours');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-parts-kit="meaning"]')).toBeVisible();
  await openForm(page, page.locator('[data-parts-kit="meaning"]'));
};
test('a moment typed earlier does not shadow the card’s when the form is reopened from the jump menu', async ({ page }) => {
  test.setTimeout(90_000);
  const kit = await boot(page);
  await openForm(page, kit);
  await sheet(page).locator('#mean-must_have_moment').fill(DRAFT);
  await closeForm(page);
  const ask = kit.locator('[data-heart-ask]');
  await expect(ask).toHaveAttribute('data-heart-ask', 'must_have_moment');
  await ask.locator('textarea').fill(MOMENT);
  await kit.locator('[data-part-action]').click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  expect((await stored(page)).must_have_moment).toBe(MOMENT);
  await openFormThroughTheJumpMenu(page);
  await expect(sheet(page).locator('#mean-must_have_moment')).toHaveValue(MOMENT);
  await sheet(page).locator('#mean-feeling_words').fill('Warm, loud and unhurried');
  await sheet(page).getByRole('button', { name: 'Save it' }).click();
  await expect(page.getByText(SAVED).first()).toBeVisible();
  const ev = await stored(page);
  expect(ev.feeling_words).toBe('Warm, loud and unhurried');
  expect(ev.must_have_moment).toBe(MOMENT);
});
