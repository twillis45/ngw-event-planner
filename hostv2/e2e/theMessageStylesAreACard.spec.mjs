// ─── THE MESSAGE'S STYLES ARE A SWIPE CARD (owner-approved invite renders,
// frames r2-5 and r2-6, 12/4/2026) ───────────────────────────────────────────
// Message shows the words as a card with the neighbor styles peeking; under it
// "Tighter · 2 of 5", the dots, ‹ › beside them, and "Style: Tighter ⌄" as the
// tap path (UX_12: every swipe has a tap). The app's order: As written,
// Tighter, Warmer, Playful, Formal (no Playful for a repast).
// HER WORDS STAY HERS (#461): over her own words, a swipe, an arrow and the
// menu each ask "Replace your edits?" with "Keep my words" lit, and the card
// springs back unless she picks Replace.
// Runs on the gold07 bundle (mock API); nothing is sent. Made-up names,
// @example.test addresses and 555-01XX numbers.
import { test, expect } from '@playwright/test';
import { previewUrl } from '../deployBase.mjs';
import { dateIn, layoutSettled } from './fixtures.mjs';

const BASE = previewUrl(Number(process.env.PW_GOLD07_PORT || 5255));
const API = 'https://gold07-mock.invalid';
const MINE = 'Supper at six. Bring a chair if you have one.';

const plan = (over = {}) => ({
  id: 'e2e-message-card', name: 'Vida’s Friendsgiving', type: 'Friendsgiving',
  date: dateIn(12), createdAt: new Date().toISOString(),
  startTime: '16:00', startTimeSource: 'host', venue: 'Vida’s place',
  rsvpCode: 'e2emessagecard00001', guestMode: 'list', guestEstimate: 2, guestCountSource: 'host',
  budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Maya Chen', email: 'maya@example.test', phone: '(410) 555-0101' }],
  ...over,
});

const open = async (page, ev = plan()) => {
  // Never send: every POST to the mock API is aborted.
  await page.route(`${API}/**`, (route) => (route.request().method() === 'POST'
    ? route.abort()
    : route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto(`${BASE}?elegant=1&open=invite`);
  await page.locator('[data-guests-kit="invite"] [data-invite-row="message"]').click({ timeout: 20_000 });
  const msg = page.locator('[data-guests-kit="invite-message"]');
  await expect(msg.locator('[data-message-styles]')).toBeVisible({ timeout: 20_000 });
  return msg;
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const name = (msg) => msg.locator('[data-style-name]');
const lit = (msg) => msg.locator('[data-style-dots] .lk-dot.on');
const styleMenu = async (page, msg) => {
  await msg.locator('[data-style-menu]').click();
  return page.getByRole('menu', { name: 'Style' });
};
const swipe = async (page, msg, from, to) => {
  // A real touch through the browser's own input (CDP), as on a phone.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  // Aim at a card at rest. Probed 12/5/2026: every first swipe started 17-50ms
  // into the page's push-in (gk-push, a translate), and later ones while the
  // last swipe's row was still sliding (lk-row transform), so the touch points
  // were read off a moving box: the race that missed on the Looks deck.
  await layoutSettled(page, { timeout: 10_000 });
  const b = await msg.locator('[data-message]').boundingBox();
  const y = b.y + Math.min(b.height / 2, 60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width * from, y }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + b.width * (from + ((to - from) * i) / 8), y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const editWords = async (page, msg) => {
  await msg.locator('[data-edit-words]').click();
  const sheet = page.getByRole('dialog', { name: 'Edit the words' });
  await sheet.locator('[data-words]').fill(MINE + '\n\nReply here: [your reply link goes here]');
  await sheet.locator('[data-save-words]').click();
  await expect(sheet).toHaveCount(0);
  await expect(msg.locator('[data-message]')).toContainText(MINE);
};

test('the card opens on its style, "As written · 1 of 5", and › steps to Tighter and keeps it', async ({ page }) => {
  const msg = await open(page);
  await expect(name(msg)).toHaveText('As written · 1 of 5');
  await expect(msg.locator('[data-style-dots] .lk-dot')).toHaveCount(5);
  await expect(lit(msg)).toHaveCount(1);
  await expect(msg.getByRole('button', { name: 'Previous style' })).toBeDisabled();
  // The neighbor peeks in its own words.
  await expect(msg.locator('[data-peek="tighter"]')).toHaveCount(1);
  const was = await msg.locator('[data-message]').innerText();
  await msg.getByRole('button', { name: 'Next style' }).click();
  await expect(name(msg)).toHaveText('Tighter · 2 of 5');
  await expect(msg.locator('[data-style-menu]')).toHaveText(/Style: Tighter/);
  expect(await msg.locator('[data-message]').innerText()).not.toBe(was);
  await expect.poll(async () => ((await stored(page)).inviteMessageDraft || {}).voice).toBe('tighter');
  await expect(page.locator('[data-guests-kit] [data-done]')).toContainText('Tighter it is. Nothing was sent.');
  // One lit button on the page, and every tap target is 44px.
  await expect(page.locator('[data-guests-kit] .primary:visible')).toHaveCount(1);
  for (const b of await msg.locator('.lk-arrow, [data-style-menu]').all()) {
    const r = await b.boundingBox();
    expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(44);
  }
});

test('a finger swipe steps one style either way; a short drag springs back', async ({ page }) => {
  const msg = await open(page);
  await swipe(page, msg, 0.8, 0.2);
  await expect(name(msg)).toHaveText('Tighter · 2 of 5');
  await swipe(page, msg, 0.5, 0.44);
  await expect(name(msg)).toHaveText('Tighter · 2 of 5');
  await swipe(page, msg, 0.2, 0.8);
  await expect(name(msg)).toHaveText('As written · 1 of 5');
  await expect.poll(async () => ((await stored(page)).inviteMessageDraft || {}).voice).toBe('as-written');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways page scroll').toBe(true);
});

test('"Style: As written ⌄" is the tap path: the five styles in the app’s order, one checked', async ({ page }) => {
  const msg = await open(page);
  const menu = await styleMenu(page, msg);
  await expect(menu.getByRole('menuitemradio')).toHaveText(['As written ✓', 'Tighter', 'Warmer', 'Playful', 'Formal']);
  await menu.getByRole('menuitemradio', { name: 'Formal' }).click();
  await expect(name(msg)).toHaveText('Formal · 5 of 5');
  await expect(msg.getByRole('button', { name: 'Next style' })).toBeDisabled();
  await expect.poll(async () => ((await stored(page)).inviteMessageDraft || {}).voice).toBe('formal');
});

test('a repast has four styles and no Playful', async ({ page }) => {
  const msg = await open(page, plan({ id: 'e2e-message-card-repast', name: 'Repast for Mr. Lewis', type: 'Repast', honoree: 'Mr. Lewis' }));
  await expect(name(msg)).toHaveText('As written · 1 of 4');
  await expect(msg.locator('[data-style-dots] .lk-dot')).toHaveCount(4);
  const menu = await styleMenu(page, msg);
  await expect(menu.getByRole('menuitemradio', { name: 'Formal' })).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: 'Playful' })).toHaveCount(0);
});

test('over her own words, a swipe, an arrow and the menu each ask first; the card springs back unless she picks Replace', async ({ page }) => {
  const msg = await open(page);
  await editWords(page, msg);
  await expect(name(msg)).toHaveText('Your own words');
  await expect(msg.locator('[data-own-words]')).toHaveText('Your own words');
  await expect(lit(msg)).toHaveCount(0);
  await expect(msg.locator('[data-style-menu]')).toHaveText(/Style: Your own words/);
  const ask = page.getByRole('dialog', { name: 'Replace your edits?' });
  const keepMine = async () => {
    await expect(ask).toBeVisible();
    await expect(ask.locator('.primary')).toHaveCount(1);
    await expect(ask.locator('.primary')).toHaveText('Keep my words');
    await ask.getByRole('button', { name: 'Keep my words' }).click();
    await expect(ask).toHaveCount(0);
    await expect(msg.locator('[data-message]')).toContainText(MINE);
    await expect(name(msg)).toHaveText('Your own words');
    expect((await stored(page)).inviteMessageDraft.edited).toBe(true);
  };
  await swipe(page, msg, 0.8, 0.2);
  await keepMine();
  // Sprung back: the card sits where it started.
  await expect(msg.locator('.lk-row')).not.toHaveAttribute('style', /translateX/);
  await msg.getByRole('button', { name: 'Next style' }).click();
  await keepMine();
  await (await styleMenu(page, msg)).getByRole('menuitemradio', { name: 'Warmer' }).click();
  await keepMine();

  await swipe(page, msg, 0.8, 0.2);
  await ask.getByRole('button', { name: 'Replace' }).click();
  await expect(ask).toHaveCount(0);
  await expect(name(msg)).toHaveText('Tighter · 2 of 5');
  await expect(msg.locator('[data-message]')).not.toContainText(MINE);
  await expect.poll(async () => !!((await stored(page)).inviteMessageDraft || {}).edited).toBe(false);
});
