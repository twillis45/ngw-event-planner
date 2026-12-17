// ─── CALLS, CHECKLIST AND THE UPDATES COMPOSER: THE FOUR 12/17/2026 RULINGS, MEASURED ──────────────────────────────────────────────────
// The owner ruled "go with your recommendations on all four" on the 12/17 Calls/Checklist/Guests audit:
//   C1 Calls draws its row of keys ONCE (the left plate), not on both plates where each copy was cut short;
//   C3 Calls has a "Start to finish" (the one NeuStartToFinish well every other section uses);
//   K1 Your checklist says its count once and lists its steps once (no "next three" beside the list, no second count);
//   G3 the Guests updates composer is closed until she taps "Write an update"; posting is unchanged.
// Each is measured at 390, 820, 1194 and 1440 in dark AND light (the theme is asserted on <html data-theme> and the page background, never
// assumed) and saved to review-artifacts/calls-checklist-composer/. Made-up plan only (@example.com); the API is mocked at the e2e fake host.
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const SHOTS = new URL('../review-artifacts/calls-checklist-composer/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ w: 390, h: 844 }, { w: 820, h: 1180 }, { w: 1194, h: 834 }, { w: 1440, h: 900 }];
const THEMES = ['dark', 'light'];

const g = (n, name, rsvp) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com' });
const EV = {
  id: 'e2e-ccc', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01',
  date: dateIn(3), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: [g(1, 'Jordan Hale', 'Yes'), g(2, 'Dee Park', 'Yes'), g(3, 'Ana Ruiz', 'Yes'), g(4, 'Sam Ortiz', 'Pending')],
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  timeline: [
    { id: 't1', task: 'Check the forecast', leadDays: -1, week: 'tomorrow', done: false, owner: '', category: 'planning', phase: 'logistics' },
    { id: 't2', task: 'Buy the charcoal', leadDays: -3, week: 'Week of', done: false, owner: '', category: 'planning', phase: 'shopping' },
    { id: 't4', task: 'Pick up the ice', leadDays: -1, week: 'Week of', done: false, owner: '', category: 'planning', phase: 'shopping' },
    { id: 't5', task: 'Set out the chairs', leadDays: 0, week: 'Day of', done: false, owner: '', category: 'planning', phase: 'setup' },
    { id: 't3', task: 'Book the date', leadDays: -20, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' },
  ],
};

const API = 'https://e2e-mock.invalid';
const UEV = {
  id: 'gk-upd', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venue: 'Pine Street Commons', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10), invitesSentAt: '2026-11-24T15:00:00.000Z',
  vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com', rsvp: 'Yes', invitedAt: '2026-11-24T15:00:00.000Z', invitedVia: 'email' }],
};
const SENT = { emails: [{ id: 'm1', created_at: '2026-11-24T15:00:00.000Z',
  delivery: { intent: 'invite', subject: 'You’re invited — Thanksgiving at ours', recipient_email: 'rosa@example.com', status: 'delivered' } }] };

const seed = (page, ev, theme) => page.addInitScript(([e, t]) => {
  try { localStorage.setItem('ngw-theme', t); } catch { /* private */ }
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
  localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, [ev, theme]);

// The theme really applied: <html data-theme> says it AND the page paints the matching ground (emulateMedia alone did not take).
const themeTook = async (page, theme) => {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const lum = await page.evaluate(() => {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g).map(Number);
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
  });
  if (theme === 'light') expect(lum, 'a light page paints a light ground').toBeGreaterThan(0.6);
  else expect(lum, 'a dark page paints a dark ground').toBeLessThan(0.4);
};
const shot = async (page, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + name + '.png' }); };
const noSideways = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
// Every control a thumb can reach is at least 44 tall (UX_11 rule 9), measured inside the scope.
const tapFloor = async (page, scope) => {
  const small = await page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href]')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => ({ who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30), h: Math.round(el.getBoundingClientRect().height) }))
    .filter((x) => x.h < 44));
  expect(small, 'controls under 44px tall in ' + scope).toEqual([]);
};
const audit = (page, scope, what) => expect.poll(() => neuAudit(page, scope), { message: 'neumorphism standards on ' + what, timeout: 12_000 }).toEqual([]);

const bootBoard = async (page, vp, theme, section) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.emulateMedia({ colorScheme: theme });
  await seed(page, EV, theme);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await openSectionByName(page, section); await sheetSettled(page);
  await themeTook(page, theme);
};

for (const theme of THEMES) for (const vp of VIEWPORTS) {
  const tag = vp.w + '-' + theme;

  test('C1 + C3: Calls draws its row of keys once and has its Start to finish — ' + tag, async ({ page }) => {
    await bootBoard(page, vp, theme, 'Calls to make');
    const main = page.locator('[data-neu-calls]');
    await expect(main).toBeVisible({ timeout: 15_000 });
    await shot(page, 'calls-' + tag);
    // C1: ONE row of keys on the whole page, and when there are two plates it is on the left one.
    await expect(page.locator('.neu-calls-chips')).toHaveCount(1);
    await expect(page.locator('[data-calls-pane="next"] .neu-calls-chip')).toHaveCount(0);
    if (await page.locator('[data-neu-calls-pair]').count()) await expect(page.locator('[data-calls-pane="now"] .neu-calls-chips')).toHaveCount(1);
    // The keys keep their one-line ellipsis (the full question is the card under them); what the ruling removes is the SECOND row. The row is
    // a strip that may scroll sideways on a phone by design, so the check is that the PAGE never does (noSideways below) and each key is a thumb target.
    for (const h of await page.locator('.neu-calls-chip').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))) expect(h, 'a call key is a thumb target').toBeGreaterThanOrEqual(44);
    // C3: Start to finish, the one NeuStartToFinish well, once, with its count in its title and its rows as doors.
    await expect(page.locator('.partpage [data-vp-path]')).toHaveCount(1);
    await expect(page.locator('.partpage [data-vp-path] .neu-vp-psh')).toHaveText(/^Start to finish · \d+ of \d+ done$/);
    await expect(page.locator('.partpage [data-vp-path]')).toHaveAttribute('aria-label', 'Your calls, start to finish');
    const rows = page.locator('.partpage [data-vp-path] .neu-vp-row');
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
    for (const h of await rows.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)))) expect(h, 'a Start to finish row is a thumb target').toBeGreaterThanOrEqual(44);
    // one list: "Comes up closer to the date" is said once on the page
    expect(await page.locator('.partpage').getByText('Comes up closer to the date', { exact: true }).count(), 'said once').toBeLessThanOrEqual(1);
    await noSideways(page);
    await tapFloor(page, '[data-neu-calls]');
    await tapFloor(page, '.partpage [data-vp-path]');
    await audit(page, '.partpage [data-vp-path]', 'Start to finish');
  });

  test('K1: Your checklist says its count once and lists its steps once — ' + tag, async ({ page }) => {
    await bootBoard(page, vp, theme, 'Your checklist');
    const here = page.locator('[data-neu-ck]');
    await expect(here).toBeVisible({ timeout: 15_000 });
    await shot(page, 'checklist-' + tag);
    const pair = (await page.locator('[data-neu-ck-pair]').count()) > 0;
    // THE COUNT ("3 of 8") appears once in the checklist's whole screen: the hero when there is one plate, the left plate's figure when two.
    const part = page.locator('.partpage');
    const counts = await part.evaluate((root) => {
      const out = [];
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        if (!el || !el.getClientRects().length) continue;
        const t = n.textContent.trim();
        if (/^\d+ of \d+$/.test(t)) out.push(t + ' @ ' + el.className);
      }
      return out;
    });
    expect(counts, 'the checklist count is said once (' + (pair ? 'two plates' : 'one plate') + ')').toHaveLength(1);
    if (pair) {
      // the left plate holds the one step up next and its one lit key, and no list of the steps after it
      await expect(page.locator('[data-ck-pane="next"] [data-step-row]')).toHaveCount(0);
      await expect(page.locator('[data-ck-then]')).toHaveCount(0);
      await expect(page.locator('[data-ck-pane="phases"] .neu-bxp-figure')).toHaveCount(0);
      await expect(page.locator('[data-ck-pane="next"] .neu-bxp-figure')).toHaveText(/^\d+ of \d+$/);
      await expect(page.locator('[data-neu-ck-pair] .neu-af-cta')).toHaveCount(1);
    }
    // ONE LIST: exactly one place lists the phases and their steps
    await expect(page.locator('.neu-ck-phases')).toHaveCount(1);
    await expect(page.locator('.partpage [data-vp-path]')).toHaveCount(0);
    const dupes = await page.locator('[data-step-row]').evaluateAll((els) => { const seen = {}; for (const e of els) seen[e.dataset.stepRow] = (seen[e.dataset.stepRow] || 0) + 1; return Object.entries(seen).filter(([, n]) => n > 1).map(([k]) => k); });
    expect(dupes, 'no step is listed twice').toEqual([]);
    await noSideways(page);
    await tapFloor(page, '[data-neu-ck]');
  });

  test('G3: the Guests updates composer is closed until she taps Write an update — ' + tag, async ({ page }) => {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.emulateMedia({ colorScheme: theme });
    const posts = [];
    await page.route(`${API}/api/events/${UEV.id}/announcements`, (r) => {
      if (r.request().method() === 'POST') {
        const body = r.request().postDataJSON().body; posts.push(body);
        return r.fulfill({ status: 200, json: { ok: true, announcement: { id: 'a1', body, created_at: '2026-11-28T15:00:00Z', removed: false }, emailing: 0, limits: { today: 1, total: 1, per_day: 3, per_event: 20 } } });
      }
      return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    });
    await page.route(`${API}/api/events/${UEV.id}/guest-threads`, (r) => r.fulfill({ status: 200, json: [] }));
    await page.route(`${API}/api/events/${UEV.id}/invite-opens`, (r) => r.fulfill({ status: 200, json: { guests: [], days: [] } }));
    await page.route(`${API}/api/events/${UEV.id}/communication/sent`, (r) => r.fulfill({ status: 200, json: SENT }));
    await seed(page, UEV, theme);
    await page.goto('?elegant=1&guests=kit&neu=1'); await settled(page);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
    await openSectionByName(page, 'Guests', { settle: 700 });
    // two plates (from 1024): Updates and questions already stand on the right plate; one pane: the Updates step opens it
    const wide = (await page.locator('[data-gp-pane="updates"]').count()) > 0;
    if (!wide) await page.locator('[data-guests-kit] [data-step="updates"]').click();
    const view = wide ? page.locator('[data-gp-pane="updates"]') : page.locator('[data-guests-kit="updates"]');
    await expect(view).toBeVisible();
    await themeTook(page, theme);
    // CLOSED: one key, no field, no kinds, no Post, no Copy or Text it; the reach line and the room left still say what it does
    const key = view.locator('[data-update-open]');
    await expect(key).toBeVisible();
    await expect(key).toHaveText('Write an update');
    await expect(key).toHaveAttribute('aria-expanded', 'false');
    await expect(view.locator('textarea')).toHaveCount(0);
    await expect(view.locator('[data-update-kind], [data-update-post], [data-update-copy], [data-update-text]')).toHaveCount(0);
    await expect(view.locator('[data-updates-reach]')).toBeVisible();
    await expect(view.locator('[data-updates-left]')).toBeVisible();
    expect((await key.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await noSideways(page);
    await shot(page, 'updates-closed-' + tag);
    await audit(page, '[data-update-compose]', 'the closed composer');
    // OPEN: one tap; the news field takes focus; nothing was sent
    await key.click();
    const news = view.getByRole('textbox', { name: 'The news for every guest' });
    await expect(news).toBeVisible();
    await expect(news).toBeFocused();
    await expect(view.locator('[data-update-open]')).toHaveCount(0);
    await expect(view.locator('[data-update-post]')).toBeDisabled();
    expect(posts).toEqual([]);
    await shot(page, 'updates-open-' + tag);
    // POSTING IS UNCHANGED: the same words go out, and the composer folds closed again
    await news.fill('Parking is on Elm St after 2.');
    await expect(view.locator('[data-update-post]')).toHaveText('Post to every invite');
    await view.locator('[data-update-post]').click();
    await expect.poll(() => posts.length).toBe(1);
    expect(posts[0]).toContain('Parking is on Elm St after 2.');
    await expect(view.locator('[data-update-open]')).toBeVisible();
    await expect(view.locator('textarea')).toHaveCount(0);
  });
}
