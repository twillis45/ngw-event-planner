// ─── AFTER, FEWER TAPS AND NO DEAD ENDS (?neu=1; owner 12/12/2026) ──────────────────────────────────────────────
// Five things, each written red first against f07610b22 and watched failing, then built:
//  1 the recap is ONE tap (the drafted note is on the step, editable; one lit key puts it on the invite link; Undo)
//    [reverses owner ruling E2 "preview, then publish" of 11/24/2026; the owner reversed it 12/12/2026]
//  2 a guest token swipes: right thanks, left skips (a distance from neuTokens.json, never fighting vertical scroll);
//    Shift+ArrowRight / Shift+ArrowLeft do the same from the keyboard, and a tap still thanks
//  3 "Sent it?" when the host returns from Text / Mail / Copy: Yes marks thanked; nothing is ever marked without that tap
//  4 a count recorded wrong can be changed after the Undo notice has gone (one tap reopens the picker, prefilled)
//  5 gift mode talks about gifts with one lit key; the "That's everyone" tick is centered; focus never drops to the body
// Made-up plan only (@example.com, 555 numbers). Shots: review-shots/after-clicks/.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/after-clicks/', import.meta.url).pathname;
const VIEWPORTS = [{ name: '390x844', width: 390, height: 844 }, { name: '1440x900', width: 1440, height: 900 }];

const GUESTS = [
  { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '202-555-0101' },
  { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '555-0102' },
  { id: 'g7', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '555-0107' },
  { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
];
const PAST = {
  id: 'e2e-after-clicks', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: GUESTS, vendors: [], budget: [], timeline: [],
};
// everything done but the count: the count is the only step open
const ONLY_COUNT = { ...PAST, id: 'e2e-after-clicks-count', guests: GUESTS.map((g) => (g.rsvp === 'Yes' ? { ...g, thankYouSent: true } : g)), recapNote: 'What a night. Thank you all.', lessons: 'Ice.' };

const boot = async (page, vp, ev = PAST) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1');
  await settled(page);
};
const event = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const guest = async (page, id) => (await event(page)).guests.find((g) => g.id === id);
const hi = (page) => page.evaluate(() => { try { return (JSON.parse(localStorage.getItem('ngw-profile') || '{}')).hostIntelligence || {}; } catch { return {}; } });
const obs = async (page, eventId) => ((((await hi(page)).domains || {}).attendance || {}).observations || []).filter((o) => o.eventId === eventId);
const shot = async (page, vp, name) => { fs.mkdirSync(SHOTS, { recursive: true }); await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + vp.name + '-' + name + '.png' }); };
const step = (page, k) => page.locator('[data-after-neu][data-after-step="' + k + '"], [data-after-neu][data-after-shown="' + k + '"]');
// the saved line floats over the board a few seconds; the audit reads the board at rest
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);
// reach the thank-yous: the count is the one tap before them
const toThanks = async (page) => { await page.locator('[data-turnout-record]').click(); await expect(step(page, 'thanks')).toBeVisible(); };
// a drag with the mouse is a pointer drag; Chromium sends the same pointer events a finger does
const drag = async (page, locator, dx, dy) => {
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 10 }); await page.mouse.up();
};

for (const vp of VIEWPORTS) {
  test.describe('After clicks at ' + vp.name, () => {
    test('1 · the recap is one tap: the draft is on the step, editable, and one lit key puts it on the invite link', async ({ page }) => {
      await boot(page, vp, { ...PAST, guests: GUESTS.map((g) => (g.rsvp === 'Yes' ? { ...g, thankYouSent: true } : g)) });
      await page.locator('[data-turnout-record]').click();
      await expect(step(page, 'recap')).toBeVisible();
      await expect(page.locator('[data-recap-preview-open]')).toHaveCount(0);                       // no Preview step
      await expect(page.locator('#v2-recap-note')).not.toHaveValue('');                              // the draft is shown, ready
      await expect(page.locator('[data-recap-publish]')).toBeEnabled();
      expect(await page.locator('[data-after-neu] .neu-af-cta:visible').count()).toBe(1);           // still one lit key
      await audit(page, '[data-after-neu]', 'the one-tap recap');
      await shot(page, vp, 'recap-inline');
      const draft = await page.locator('#v2-recap-note').inputValue();
      expect((await event(page)).recapNote || '').toBe('');                                         // drafted is not published
      await page.locator('[data-recap-publish]').click();                                           // THE one tap
      await expect.poll(async () => (await event(page)).recapNote).toBe(draft);
      await expect(page.getByRole('button', { name: 'Undo' }).first()).toBeVisible();
      await page.getByRole('button', { name: 'Undo' }).first().click();
      await expect.poll(async () => (await event(page)).recapNote || '').toBe('');                  // Undo takes it back
    });

    test('1 · editing the note before publishing still works', async ({ page }) => {
      await boot(page, vp, { ...PAST, guests: GUESTS.map((g) => (g.rsvp === 'Yes' ? { ...g, thankYouSent: true } : g)) });
      await page.locator('[data-turnout-record]').click();
      await page.locator('#v2-recap-note').fill('Mine, edited.');
      await page.locator('[data-recap-publish]').click();
      await expect.poll(async () => (await event(page)).recapNote).toBe('Mine, edited.');
    });

    test('2 · a token swipes right to thank and left to skip; the keyboard does the same; a tap still thanks; a vertical drag does nothing', async ({ page }) => {
      // one yes nobody acts on: skipping the last one finishes the step and the page moves on (audit DL11 review, 12/29/2026)
      await boot(page, vp, { ...PAST, guests: [...GUESTS, { id: 'g8', name: 'Lee Chan', rsvp: 'Yes', email: 'lee@example.com' }] });
      await toThanks(page);
      const tok = (n) => page.locator('.neu-af-tray').first().getByRole('button', { name: new RegExp('^' + n) });
      const dist = TOK.size.swipe;
      expect(dist, 'the swipe distance is a token').toBeGreaterThan(0);
      await drag(page, tok('Jordan Hale'), dist + 12, 0);                                           // right: thanked
      await expect.poll(async () => (await guest(page, 'g1')).thankYouSent).toBe(true);
      await drag(page, tok('Dee Park'), -(dist + 12), 0);                                           // left: skipped, not thanked
      await expect.poll(async () => (await guest(page, 'g2')).thankYouSkipped).toBe(true);
      expect((await guest(page, 'g2')).thankYouSent).not.toBe(true);
      await drag(page, tok('Ana Ruiz'), dist - 20, 0);                                              // too short: nothing
      await drag(page, tok('Ana Ruiz'), 4, 120);                                                    // vertical: that is a scroll, nothing
      await page.waitForTimeout(250);
      const ana = await guest(page, 'g7');
      expect(ana.thankYouSent || ana.thankYouSkipped || false).toBe(false);
      await tok('Ana Ruiz').focus();                                                                // the keyboard path
      await page.keyboard.press('Shift+ArrowLeft');
      await expect.poll(async () => (await guest(page, 'g7')).thankYouSkipped).toBe(true);
      await page.keyboard.press('Shift+ArrowRight');
      await expect.poll(async () => (await guest(page, 'g7')).thankYouSent).toBe(true);
      await tok('Dee Park').click();                                                                // the tap path is unchanged
      await expect.poll(async () => (await guest(page, 'g2')).thankYouSent).toBe(true);
      await expect(page.locator('.neu-af-tray').first().locator('.neu-af-token').first()).toHaveCSS('touch-action', 'pan-y');   // never fights the page's scroll
    });

    test('3 · "Sent it?" appears on return from Text, Mail or Copy, and Yes is the only thing that marks thanked', async ({ page }) => {
      await boot(page, vp);
      await toThanks(page);
      await page.locator('[data-thanks-open]').click();
      const run = page.locator('[data-thanks-run]');
      await expect(run).toBeVisible();
      await page.evaluate(() => { document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="sms:"], a[href^="mailto:"]'); if (a) e.preventDefault(); }, true); });
      const away = () => page.evaluate(async () => {
        const set = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); };
        set('hidden'); await new Promise((r) => setTimeout(r, 50)); set('visible'); window.dispatchEvent(new Event('focus'));
      });
      await away();                                                                                 // came back without ever leaving for a message
      await expect(run.getByText('Sent it?')).toHaveCount(0);
      await run.getByRole('link', { name: /Open in Messages/ }).click();                            // Text
      await expect(run.getByText('Sent it?')).toHaveCount(0);                                       // not while still here
      await away();
      await expect(run.getByText('Sent it?')).toBeVisible();
      expect((await guest(page, 'g1')).thankYouSent).not.toBe(true);                                // asking marks nothing
      expect(await run.locator('.neu-af-cta:visible').count()).toBe(1);                             // still one lit key: Yes is it
      await audit(page, '[data-thanks-run]', 'the Sent it prompt');
      await shot(page, vp, 'sent-it');
      await run.getByRole('button', { name: 'Not yet' }).click();                                   // dismiss: nothing marked, prompt gone
      await expect(run.getByText('Sent it?')).toHaveCount(0);
      expect((await guest(page, 'g1')).thankYouSent).not.toBe(true);
      await run.getByRole('button', { name: 'Copy', exact: true }).click();                         // Copy arms it too
      await away();
      await expect(run.getByText('Sent it?')).toBeVisible();
      await run.getByRole('button', { name: 'Yes', exact: true }).click();                          // one tap
      await expect.poll(async () => (await guest(page, 'g1')).thankYouSent).toBe(true);
      await expect(run.getByText('Sent it?')).toHaveCount(0);
    });

    test('4 · a wrong count can be changed after the Undo notice is gone, once, reconciled in place', async ({ page }) => {
      await boot(page, vp, ONLY_COUNT);
      await page.locator('[data-turnout-record]').click();                                          // "All 6 came"
      await expect.poll(async () => (await obs(page, ONLY_COUNT.id)).length).toBe(1);
      await expect(page.locator('.toast').first()).toBeHidden({ timeout: 15_000 });                 // the Undo notice has left
      await page.locator('[data-step-row="turnout"]').click();                                      // reopen the step
      await expect(page.locator('.neu-af-hero')).toContainText('6 came.');
      await page.locator('[data-turnout-change]').click();                                          // ONE tap reopens the picker
      await expect(page.getByLabel('Number who came')).toHaveValue('6');                            // prefilled
      await audit(page, '[data-after-neu]', 'the reopened count');
      await shot(page, vp, 'count-edit');
      await page.getByRole('button', { name: 'One fewer' }).click();
      await page.locator('[data-turnout-record]').click();
      await expect(page.locator('.neu-af-hero')).toContainText('5 came.');
      const o = await obs(page, ONLY_COUNT.id);
      expect(o.length, 'one observation, not two').toBe(1);
      expect(o[0].actual).toBe(5);
      expect((await hi(page)).eventsObserved, 'one event observed').toBe(1);
      await page.getByRole('button', { name: 'Undo' }).first().click();                              // the change has its own Undo: back to 6
      await expect.poll(async () => (await obs(page, ONLY_COUNT.id))[0].actual).toBe(6);
    });

    test('5 · gift mode speaks of gifts with one lit key; the done tick is centered; focus never drops to the body', async ({ page }) => {
      await boot(page, vp);
      await toThanks(page);
      await page.getByRole('button', { name: 'Gift', exact: true }).click();
      const block = page.locator('[data-gift-log]');
      await expect(block).not.toContainText('sends nothing');
      await expect(block).not.toContainText('Marking thanked');
      await expect(block.locator('.neu-af-cta:visible')).toHaveCount(1);
      await expect(block.locator('.neu-af-cta')).not.toContainText('Write the thank-yous');
      await expect(block.locator('.neu-af-cta')).toContainText(/gift/i);
      await page.getByRole('button', { name: 'Thanked', exact: true }).click();                      // thanks mode keeps its copy and key
      await expect(block).toContainText('sends nothing');
      await expect(block.locator('.neu-af-cta')).toContainText('Write the thank-yous');
      await page.locator('[data-thanks-all]').focus();                                              // the keyboard path
      await page.keyboard.press('Enter');
      await expect.poll(() => page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? (a.className || a.tagName) : ''; })).not.toBe('');
      // the step moves on and the control unmounts, so focus lands on the new step's heading; the Undo is one Tab away (merged with the a11y branch, 12/12/2026)
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => (document.activeElement && document.activeElement.className) || '')).toContain('toast-undo');
    });

    test('5 · the "That’s everyone" tick sits in the middle of its mark', async ({ page }) => {
      await boot(page, vp, ONLY_COUNT);
      await page.locator('[data-turnout-record]').click();
      const mark = page.locator('.neu-af-donemark').first();
      await expect(mark).toBeVisible();
      const [m, t] = await Promise.all([mark.boundingBox(), mark.locator('svg').first().boundingBox()]);
      expect(Math.abs((t.x + t.width / 2) - (m.x + m.width / 2)), 'horizontal center').toBeLessThanOrEqual(1);
      expect(Math.abs((t.y + t.height / 2) - (m.y + m.height / 2)), 'vertical center').toBeLessThanOrEqual(1);
      await shot(page, vp, 'done-tick');
    });
  });
}
