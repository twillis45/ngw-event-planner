// ─── A GUEST'S REPLY IS ONLY WHAT SHE SAID (Guests path audit, 12/3/2026) ───
// F-18: the reply form started on "Meal: Standard", so a guest who never
// touched the meal was sent as meal "Standard" and the host's list showed it as
// her answer. The food plan's meal tally (lib/dietRows mealTally) counts
// "Standard" as a pick and only '' / '—' as none. Now nothing is picked, and an
// untouched meal is sent as '—' (no answer).
// F-19: after "Send my reply" the header still said "3 have said yes" while the
// card under it said "You + 3 others going · 1 of you". The header counts her
// yes too, and "1 of you" says "Just you".
// The guest is a stranger: empty storage, the invite from the mocked backend
// (as aGuestCanChangeOrDeleteHerReply). Made-up names; nothing real is sent.
import { test, expect } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const CODE = 'reply-only-what-she-said-01';
const EVENT = {
  id: 'ev-reply-only', name: 'Supper at ours', type: 'Dinner Party',
  date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: CODE, goingCount: 3, goingPeople: 3,
};

const serve = async (page) => {
  const submit = [];
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 404, json: { detail: 'not found' } }));
  await page.route(`${API}/api/public/invite/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, event: EVENT } }));
  await page.route(`${API}/api/public/rsvp/${CODE}`, (r) => {
    submit.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, json: { ok: true, submitted_at: '2026-12-03T12:00:00Z' } });
  });
  return submit;
};

const sayYes = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?rsvp=' + CODE);
  await expect(page.getByRole('radio', { name: /Yes, I.m in/i }).first()).toBeVisible();
  await page.waitForTimeout(2600);   // past the staged entrance
  await page.getByRole('radio', { name: /Yes, I.m in/i }).first().click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Casey Morgan');
};

// OWNER RULING 12/15/2026 19:07 ("default guests to standard meal") SUPERSEDES F-18 (12/3): an untouched meal reads as the app's own
// Standard (lib/guestMeal), preselected in the picker, sent as Standard; a guest who declines sends no meal.
test('12/15: Standard is preselected, and an untouched meal is sent as Standard; a change keeps; a decline sends none', async ({ page }) => {
  const submit = await serve(page);
  await sayYes(page);
  const meals = page.locator('button.chip').filter({ hasText: /^(Standard|Vegetarian|Vegan|Pescatarian)$/ });
  await expect(meals).toHaveCount(4);
  await expect(meals.and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
  await expect(page.locator('button.chip[aria-pressed="true"]').filter({ hasText: /^Standard$/ })).toHaveCount(1);
  await page.getByRole('button', { name: /^Send my reply$/ }).click();
  await expect.poll(() => submit.length).toBe(1);
  expect(submit[0].meal).toBe('Standard');
});
test('12/15: a meal she changed is kept', async ({ page }) => {
  const submit = await serve(page);
  await sayYes(page);
  await page.locator('button.chip').filter({ hasText: /^Vegan$/ }).click();
  await page.getByRole('button', { name: /^Send my reply$/ }).click();
  await expect.poll(() => submit.length).toBe(1);
  expect(submit[0].meal).toBe('Vegan');
});
test('12/15: a guest who declines sends no meal', async ({ page }) => {
  const submit = await serve(page);
  await page.goto('?rsvp=' + CODE);
  await page.waitForTimeout(2600);
  await page.getByRole('radio', { name: /Can.t make it/i }).first().click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Casey Morgan');
  await page.getByRole('button', { name: /^Send my reply$/ }).click();
  await expect.poll(() => submit.length).toBe(1);
  expect(submit[0].meal).toBe('—');
});

test('F-19: after her yes, the header and the card count the same people', async ({ page }) => {
  await serve(page);
  await sayYes(page);
  await page.getByRole('button', { name: /^Send my reply$/ }).click();
  await expect(page.getByText(/You’re in/).first()).toBeVisible();
  const body = await page.locator('body').innerText();
  expect(body).not.toContain('3 have said yes');
  // One count after her yes (owner, 12/6/2026: "We're repeating information"):
  // the "You're in" moment says it, counting her, and the header line is quiet.
  expect(body).toContain('You + 3 others going');
  expect(body).not.toContain('have said yes');
  expect(body).not.toMatch(/\b1 of you\b/);
  expect(body).toContain('Just you');
});
