// ─── AFTER IN THE DEPTH LOOK (?neu=1; canvas AF0–AF6, owner 12/12/2026) ──────────────────────────────────────
// The canvas's After, one question per screen, checked in a real browser at 390x844: the count on a keypad records the
// host's own number; the guests are tokens that carry a gift and a thanked light; the recap is previewed before it is put on
// the invite link; the lesson saves; every step is then a well. Sizes are MEASURED against neuTokens.json (the one source),
// not looked at. Each screen is saved to review-shots/after-neu/ for review. Made-up plan only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/after-neu/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });

const PAST = {
  id: 'e2e-after-neu', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
    { id: 'g4', name: 'Kim Nash', rsvp: 'No', email: 'kim@example.com' },
    { id: 'g5', name: 'Lee Cho', rsvp: 'Maybe', email: 'lee@example.com' },
    { id: 'g6', name: 'Pat Reyes', rsvp: 'No', email: 'pat@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};

const boot = async (page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PAST);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
};
const event = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const reconciled = (page) => page.evaluate((id) => {
  try { const p = JSON.parse(localStorage.getItem('ngw-profile') || '{}'); return !!(p.hostIntelligence && p.hostIntelligence.reconciled && p.hostIntelligence.reconciled[id]); } catch { return false; }
}, PAST.id);
const px = (n) => n + 'px';
const css = (page, sel, prop) => page.locator(sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
const shot = (page, name) => page.screenshot({ path: SHOTS + name + '.png' });

test('After, in the depth look: count, gifts, thank-yous, recap, lesson, done', async ({ page }) => {
  await boot(page);
  const step = (k) => page.locator('[data-after-neu][data-after-step="' + k + '"]');

  await test.step('AF1 · the count is a carved number between two keys, short, and starts empty', async () => {
    await expect(step('turnout')).toBeVisible({ timeout: 15_000 });
    const field = page.getByLabel('Number who came');
    await expect(field).toHaveValue('');
    await expect(field).toHaveAttribute('placeholder', '6');             // the plan's count shows dim; it is never taken as the answer
    await expect(page.locator('[data-turnout-record]')).toBeDisabled();  // nothing entered, nothing to record
    expect(await css(page, '.neu-af-hero', 'borderTopLeftRadius')).toBe(px(TOK.radius.hero));
    expect(await css(page, '.neu-af-cta', 'height')).toBe(px(TOK.size.cta));
    expect(await css(page, '.neu-af-count', 'minHeight')).toBe(px(TOK.size.display));
    expect(await css(page, '.neu-af-key.is-round', 'width')).toBe(px(TOK.size.tap));
    // minimal: the whole plate is one number and one key (it was ~500px as a keypad)
    expect(await page.locator('.neu-af-hero').evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(280);
    await noSideScroll(page);
    await shot(page, 'AF1-count');
    await page.getByRole('button', { name: 'One fewer' }).click();        // from empty, the keys start at the planned count
    await expect(field).toHaveValue('5');
    await page.getByRole('button', { name: 'One more' }).click();
    await expect(field).toHaveValue('6');
    await field.fill('2');
    await page.locator('[data-turnout-record]').click();
    await expect.poll(() => reconciled(page)).toBe(true);
    await expect(step('thanks')).toBeVisible();                          // the next step lights by itself
  });

  await test.step('AF2 · guests are tokens; a gift rides on the token; the thanked light turns', async () => {
    await expect(page.locator('.neu-af-tray').first().locator('.neu-af-token')).toHaveCount(2);
    expect(await css(page, '.neu-af-disc', 'width')).toBe(px(TOK.size.token));
    expect(await css(page, '.neu-af-tray', 'borderTopLeftRadius')).toBe(px(TOK.radius.tray));
    // four who did not say yes: a dropdown, not four chips
    const add = page.getByLabel('Add a gift from someone who couldn’t come');
    await expect(add).toBeVisible();
    expect(await add.evaluate((el) => getComputedStyle(el).appearance)).toBe('none');
    await noSideScroll(page);
    await shot(page, 'AF2-tokens');
    await add.selectOption({ label: 'Sam Ortiz' });
    await expect(page.getByRole('button', { name: /^Sam Ortiz.*gift received/ })).toBeVisible();
    await page.getByRole('button', { name: /^Jordan Hale/ }).click();
    await page.getByRole('button', { name: 'Gift received', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Jordan Hale.*gift received/ })).toBeVisible();
    await page.getByLabel('What Jordan Hale gave').fill('A bottle of wine');
    await page.getByLabel('What Jordan Hale gave').blur();
    await page.getByRole('button', { name: 'Mark thanked', exact: true }).click();
    await expect.poll(async () => { const e = await event(page); const j = e.guests.find((g) => g.id === 'g1'); return [j.giftReceived, j.giftWhat, j.thankYouSent].join('|'); }).toBe('true|A bottle of wine|true');
    await expect(page.locator('.neu-af-sub').first()).toContainText('1 of 2 thanked');
    await shot(page, 'AF2b-a-gift-and-a-thank-you');
    await page.getByRole('button', { name: /^Dee Park/ }).click();
    await page.getByRole('button', { name: 'Mark thanked', exact: true }).click();
    await expect(step('recap')).toBeVisible();                           // every yes thanked → the recap
  });

  await test.step('AF4 · the recap is previewed before it is put on the invite link', async () => {
    await expect(page.locator('[data-recap-preview-open]')).toBeDisabled();   // nothing drafted yet
    await page.locator('#v2-recap-note').fill('What a night. Thank you all for coming.');
    await noSideScroll(page);
    await shot(page, 'AF4a-recap-draft');
    await page.locator('[data-recap-preview-open]').click();
    await expect(page.locator('[data-recap-preview]')).toContainText('What a night.');
    expect((await event(page)).recapNote || '').toBe('');                // previewed is not published
    await shot(page, 'AF4b-recap-preview');
    await page.locator('[data-recap-publish]').click();
    await expect.poll(async () => (await event(page)).recapNote).toBe('What a night. Thank you all for coming.');
    await expect(step('lesson')).toBeVisible();
  });

  await test.step('AF5 · one lesson saves; AF6 · every step is then a well that opens again', async () => {
    await expect(page.locator('[data-lesson-save]')).toBeDisabled();
    await page.locator('#v2-lesson').fill('Get three bags of ice per cooler.');
    await shot(page, 'AF5-lesson');
    await page.locator('[data-lesson-save]').click();
    await expect(step('done')).toBeVisible();
    await expect(page.locator('.neu-af-done')).toContainText('That’s everyone.');
    await expect(page.locator('.neu-af-rows .neu-af-row')).toHaveCount(4);
    expect(await css(page, '.neu-af-donemark', 'width')).toBe(px(TOK.size.doneMark));
    // the tick is the done colour (a light, not grey ink), and the money row's name stays on one line
    expect(await page.locator('.neu-af-donemark svg').first().evaluate((el) => getComputedStyle(el).color)).toBe(await page.evaluate(() => { const d = document.createElement('i'); d.style.color = getComputedStyle(document.querySelector('[data-neu]')).getPropertyValue('--neu-c-led-ok'); document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }));
    expect(await page.locator('[data-after-money] span').first().evaluate((el) => el.getBoundingClientRect().height < 24)).toBe(true);
    await noSideScroll(page);
    await shot(page, 'AF6-all-done');
    await page.locator('.neu-af-rows .neu-af-row').first().click();      // a done step opens again
    await expect(step('turnout')).toBeVisible();
    await expect(page.locator('.neu-af-hero')).toContainText('2 came.');
  });
});
