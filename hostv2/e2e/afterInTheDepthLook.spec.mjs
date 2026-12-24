// ─── AFTER IN THE DEPTH LOOK (?neu=1; canvas AF0–AF6, owner 12/12/2026) ──────────────────────────────────────
// The canvas's After, one question per screen, checked in a real browser at 390x844: the count on a keypad records the
// host's own number; the guests are tokens that carry a gift and a thanked light; the recap is previewed before it is put on
// the invite link; the lesson saves; every step is then a well. Sizes are MEASURED against neuTokens.json (the one source),
// not looked at. Each screen is saved to review-shots/after-neu/ for review. Made-up plan only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/after-neu/', import.meta.url).pathname;
// Every viewport the app is held to: small and large phones, tablet portrait and both landscapes, a laptop. Each runs the whole flow.
const VIEWPORTS = [
  { name: '390x844', width: 390, height: 844 },       // the flagship phone; its shots are the ones kept in the repo
  { name: '375x667', width: 375, height: 667 },       // the smallest phone still sold
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },     // tablet, portrait
  { name: '1024x768', width: 1024, height: 768 },     // tablet, landscape
  { name: '1194x834', width: 1194, height: 834 },     // iPad Pro 11, landscape
  { name: '1440x900', width: 1440, height: 900 },     // a laptop
];

const PAST = {
  id: 'e2e-after-neu', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
    { id: 'g7', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '555-0107' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
    { id: 'g4', name: 'Kim Nash', rsvp: 'No', email: 'kim@example.com' },
    { id: 'g5', name: 'Lee Cho', rsvp: 'Maybe', email: 'lee@example.com' },
    { id: 'g6', name: 'Pat Reyes', rsvp: 'No', email: 'pat@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};

const boot = async (page, vp) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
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
const shot = async (page, vp, name) => {
  const dir = vp.name === '390x844' ? SHOTS : SHOTS + vp.name + '/';
  fs.mkdirSync(dir, { recursive: true });
  await page.waitForTimeout(450);                    // a sheet slides in; shoot it at rest
  return page.screenshot({ path: dir + name + '.png' });
};
// Every control a thumb can hit is at least 44px each way (the repo's floor is --tap-min 46; 44 is Apple's).
// …and a step is measured at rest: the handoff (the finished card flying into its light, the next step rising) has finished.
const atRest = (page) => page.waitForFunction(() => !document.querySelector('[data-handoff-ghost]') && !(document.querySelector('.neu-af-body') && document.querySelector('.neu-af-body').getAnimations().length), null, { timeout: 5000 });
const reachable = async (page, scope) => {
  await atRest(page);
  const small = await page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href], input, textarea, select')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.id || el.tagName).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44 || x.w < 44));
  expect(small, 'controls under 44px').toEqual([]);
  // …and the screen keeps the neumorphism standards (e2e/neumorphismStandards.mjs): spacing, one light, contrast, one lit key.
  const where = (await page.locator(scope).first().getAttribute('data-after-step')) || scope;
  expect.soft(await neuAudit(page, scope), 'neumorphism standards on ' + where).toEqual([]);
};

for (const vp of VIEWPORTS) test('After, in the depth look, at ' + vp.name + ': count, gifts, thank-yous, recap, lesson, done', async ({ page }) => {
  await boot(page, vp);
  const step = (k) => page.locator('[data-after-neu][data-after-step="' + k + '"]');

  await test.step('AF1 · the count is a carved number between two keys, short, and starts empty', async () => {
    await expect(step('turnout')).toBeVisible({ timeout: 15_000 });
    const field = page.getByLabel('Number who came');
    await expect(field).toHaveValue('');
    await expect(field).toHaveAttribute('placeholder', '6');             // the plan's count shows dim; it is never taken as the answer
    await expect(page.locator('[data-turnout-record]')).toHaveText('All 6 came');   // untouched, the key names the claim; one tap records it
    expect(await css(page, '.neu-af-hero', 'borderTopLeftRadius')).toBe(px(TOK.radius.hero));
    expect(await css(page, '.neu-af-cta', 'height')).toBe(px(TOK.size.cta));
    expect(await css(page, '.neu-af-count', 'minHeight')).toBe(px(TOK.size.display));
    expect(await css(page, '.neu-af-key.is-round', 'width')).toBe(px(TOK.size.tap));
    // minimal: the whole plate is one number and one key (it was ~500px as a keypad)
    expect(await page.locator('.neu-af-hero').evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(vp.width >= TOK.size.bxMin ? 320 : 280);   // two panes: the same card in a narrower plate wraps its fine print once more
    // (the upright iPad, 768 to 1023, stacks After's two plates across the screen, so the card takes its plate's width: round-4 review 12/12/2026)
    if (vp.width < 768 || vp.width >= TOK.size.bxMin) expect(await page.locator('.neu-af-hero').evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(TOK.size.measure);
    await noSideScroll(page);
    await reachable(page, '[data-after-neu]');
    await shot(page, vp, 'AF1-count');
    await page.getByRole('button', { name: 'One fewer' }).click();        // from empty, the keys start at the planned count
    await expect(field).toHaveValue('5');
    await page.getByRole('button', { name: 'One more' }).click();
    await expect(field).toHaveValue('6');
    await field.fill('2');
    await expect(page.locator('[data-turnout-record]')).toHaveText('Record it');   // touched: now it records the number she typed
    await page.locator('[data-turnout-record]').click();
    await expect.poll(() => reconciled(page)).toBe(true);
    await expect(step('thanks')).toBeVisible();                          // the next step lights by itself
  });

  await test.step('AF2 · a token is the control: Gift mode marks a gift in one tap, no extra key, and the guests who couldn’t come are tokens too', async () => {
    await expect(page.locator('.neu-af-tray').first().locator('.neu-af-token')).toHaveCount(3);
    expect(await css(page, '.neu-af-disc', 'width')).toBe(px(TOK.size.token));
    expect(await css(page, '.neu-af-tray', 'borderTopLeftRadius')).toBe(px(TOK.radius.tray));
    await expect(page.locator('[data-thanks-all]')).toHaveText('Mark all 3 thanked');   // the whole list is one key
    await noSideScroll(page);
    await reachable(page, '[data-after-neu]');
    await shot(page, vp, 'AF2-tokens');
    await page.getByRole('button', { name: 'Gift', exact: true }).click();              // 1 tap: the mode
    await expect(page.locator('.neu-af-tray').nth(1).locator('.neu-af-token')).toHaveCount(4);   // Sam, Kim, Lee, Pat: tokens, not a dropdown
    await expect(page.getByLabel('Add a gift from someone who couldn’t come')).toHaveCount(0);
    await page.getByRole('button', { name: /^Sam Ortiz/ }).click();                     // 1 tap: a gift from someone who couldn’t come
    await page.getByRole('button', { name: /^Jordan Hale/ }).click();                   // 1 tap: a gift from a guest
    await expect(page.getByRole('button', { name: /^Jordan Hale/, pressed: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Sam Ortiz/, pressed: true })).toBeVisible();
    await page.getByLabel('What Jordan Hale gave').fill('A bottle of wine');            // optional detail, typed, never required
    await page.getByLabel('What Jordan Hale gave').blur();
    await expect.poll(async () => { const g = (await event(page)).guests; const j = g.find((x) => x.id === 'g1'); const sam = g.find((x) => x.id === 'g3'); return [j.giftReceived, j.giftWhat, sam.giftReceived].join('|'); }).toBe('true|A bottle of wine|true');
    await shot(page, vp, 'AF2b-gifts-in-three-taps');
  });

  await test.step('AF3 · the thank-you run is a deck: the next note on top, the rest behind; Mark thanked is a record', async () => {
    await page.locator('[data-thanks-open]').click();
    const run = page.locator('[data-thanks-run]');
    await expect(run).toBeVisible();
    await expect(run.locator('[data-thanks-card]')).toContainText('Jordan Hale');
    await expect(run.locator('[data-thanks-card]')).toContainText('thank you for the bottle of wine');   // the note names what they gave, once (she typed "A bottle of wine")
    await expect(run.locator('[data-thanks-card]')).not.toContainText('the A bottle');
    await expect(run.locator('.neu-af-deck > i')).toHaveCount(2);                       // two more notes wait behind it
    await expect(run.locator('.neu-af-next')).toContainText('Up next');
    await expect(run.getByRole('button', { name: 'Copy', exact: true })).toBeVisible();
    expect(await css(page, '[data-thanks-card]', 'borderTopLeftRadius')).toBe(px(TOK.radius.card));
    expect(await css(page, '[data-thanks-mark]', 'height')).toBe(px(TOK.size.cta));
    expect(await css(page, '[data-thanks-skip]', 'height')).toBe(px(TOK.size.cta));
    await noSideScroll(page);
    await reachable(page, '[data-thanks-run]');
    await shot(page, vp, 'AF3-the-run');
    await run.locator('[data-thanks-mark]').click();
    await expect(run.locator('[data-thanks-card]')).toContainText('Dee Park');
    await expect(run.locator('.neu-af-bigcount')).toHaveText('1 of 3');
    await run.locator('[data-thanks-rest]').click();                                     // the other two, in one tap
    await expect(run.locator('.neu-af-done')).toContainText('That’s everyone.');
    await expect.poll(async () => (await event(page)).guests.filter((g) => g.rsvp === 'Yes' && g.thankYouSent === true).length).toBe(3);
    await shot(page, vp, 'AF3b-the-run-done');
    await page.keyboard.press('Escape');                                                 // close the sheet
    await expect(step('recap')).toBeVisible();                                           // every yes thanked → the recap
  });

  await test.step('AF4 · the recap is drafted on the step and ONE tap puts it on the invite link (owner 12/12/2026 reversed E2: no preview step)', async () => {
    await expect(page.locator('#v2-recap-note')).not.toHaveValue('');         // it arrives drafted: review, not a blank page
    await expect(page.locator('[data-recap-publish]')).toBeEnabled();
    await expect(page.locator('[data-recap-preview-open]')).toHaveCount(0);
    expect((await event(page)).recapNote || '').toBe('');                        // drafted is not published
    await page.locator('#v2-recap-note').fill('What a night. Thank you all for coming.');
    await noSideScroll(page);
    await reachable(page, '[data-after-neu]');
    await shot(page, vp, 'AF4a-recap-draft');
    await page.locator('[data-recap-publish]').click();
    await expect.poll(async () => (await event(page)).recapNote).toBe('What a night. Thank you all for coming.');
    await expect(step('lesson')).toBeVisible();
  });

  await test.step('AF5 · one lesson saves; AF6 · every step is then a well that opens again', async () => {
    await expect(page.locator('[data-lesson-save]')).toBeDisabled();
    await page.locator('#v2-lesson').fill('Get three bags of ice per cooler.');
    await shot(page, vp, 'AF5-lesson');
    await page.locator('[data-lesson-save]').click();
    await expect(step('done')).toBeVisible();
    await expect(page.locator('.neu-af-done')).toContainText('That’s everyone.');
    await expect(page.locator('.neu-af-rows .neu-af-row')).toHaveCount(4);
    expect(await css(page, '.neu-af-donemark', 'width')).toBe(px(TOK.size.doneMark));
    // the tick is the done dome (owner 12/15/2026 19:28, neu-dot.css "THE DONE CHECK, THE SAME DOME"): its fill is --neu-dot-done and its stroke the plate's page tone, --neu-dot-check-ink; and the money row's name stays on one line
    const tokenColour = (name) => page.evaluate((n) => { const d = document.createElement('i'); d.style.color = getComputedStyle(document.querySelector('[data-neu]')).getPropertyValue(n); document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }, name);
    const tick = page.locator('.neu-af-donemark svg').first();
    expect(await tick.evaluate((el) => getComputedStyle(el).color)).toBe(await tokenColour('--neu-dot-check-ink'));
    expect(await tick.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(await tokenColour('--neu-dot-done'));
    expect(await page.locator('[data-after-money] span').first().evaluate((el) => el.getBoundingClientRect().height < 24)).toBe(true);
    await noSideScroll(page);
    await reachable(page, '[data-after-neu]');
    await shot(page, vp, 'AF6-all-done');
    await page.locator('.neu-af-rows .neu-af-row').first().click();      // a done step opens again
    await expect(step('turnout')).toBeVisible();
    await expect(page.locator('.neu-af-hero')).toContainText('2 came.');
  });
});

// The whole list is ONE tap (owner 12/12/2026: "too many clicks … for the whole list"): the count first, then a single key.
test('After, in the depth look: the count and the whole thank-you list are two taps in all, one Undo for the list', async ({ page }) => {
  const vp = VIEWPORTS[0];
  await boot(page, vp);
  await page.locator('[data-turnout-record]').click();                                  // tap 1: "All 6 came"
  await expect.poll(() => reconciled(page)).toBe(true);
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible();
  await page.locator('[data-thanks-all]').click();                                       // tap 2: the whole list
  await expect.poll(async () => (await event(page)).guests.filter((g) => g.rsvp === 'Yes' && g.thankYouSent === true).length).toBe(3);
  await expect(page.locator('.toast').first()).toContainText('Marked 3 thanked.');
  await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();        // one Undo takes all three back
  await expect(page.locator('[data-after-neu][data-after-step="recap"]')).toBeVisible(); // and the next screen lights by itself
});

// Past eight guests who couldn’t come a grid is a wall, so a dropdown takes over (and wears the depth look).
test('After, in the depth look: past eight guests who couldn’t come, a dropdown takes over', async ({ page }) => {
  const vp = VIEWPORTS[0];
  const many = { ...PAST, id: 'e2e-after-neu-many', guests: [PAST.guests[0], ...Array.from({ length: 9 }, (_, n) => ({ id: 'n' + n, name: 'Guest Number' + n, rsvp: 'No' }))] };
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, many);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await page.getByLabel('Number who came').fill('1');
  await page.locator('[data-turnout-record]').click();
  await page.getByRole('button', { name: 'Gift', exact: true }).click();
  const add = page.getByLabel('Add a gift from someone who couldn’t come');
  await expect(add).toBeVisible();
  expect(await add.evaluate((el) => getComputedStyle(el).appearance)).toBe('none');       // the depth look's dropdown, not the browser's box
  await add.selectOption({ label: 'Guest Number3' });
  await expect(page.getByRole('button', { name: /^Guest Number3/, pressed: true })).toBeVisible();
});
