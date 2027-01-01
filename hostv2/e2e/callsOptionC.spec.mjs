// ─── CALLS TO MAKE, OPTION C, MEASURED (?neu=1; owner 12/17/2026, "Build option C") ──────────────────────────────────────────────────
// The call in front of you is a card: its question large, its answers as keys with our pick already chosen (the one selected recipe), and
// "Go with our pick" the ONLY lit key on the screen. Under it (beside it from 1280) every open call is a row with its WHOLE name and one
// status line. Tapping an answer only chooses it (the key then reads "Go with this one"); the lit key settles. Tapping a row swaps the card
// to that call and the list keeps its order.
// Measured at 390, 820 and 1440 in dark AND light; the theme is asserted on <html data-theme> and the page ground, never assumed. Nothing
// is sent (the API is the e2e fake host, answered empty by the fixtures); made-up plan, @example.com only. Screens are saved to
// review-artifacts/calls-redesign-build/ and the numbers are logged as one JSON line per screen ("CALLS-C-MEASURE").
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled, railColumns } from './fixtures.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-artifacts/calls-redesign-build/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ w: 390, h: 844 }, { w: 820, h: 1180 }, { w: 1440, h: 900 }];
const THEMES = ['dark', 'light'];
const g = (n, name, rsvp) => ({ id: 'g' + n, name, rsvp, email: 'g' + n + '@example.com' });
const EV = {
  id: 'e2e-calls-c', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01',
  date: dateIn(3), startTime: '14:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: [g(1, 'Jordan Hale', 'Yes'), g(2, 'Dee Park', 'Yes'), g(3, 'Ana Ruiz', 'Yes'), g(4, 'Sam Ortiz', 'Pending')],
  vendors: [], totalBudget: 600, budget: [], foodChoices: {},
  timeline: [
    { id: 't1', task: 'Check the forecast', leadDays: -1, week: 'tomorrow', done: false, owner: '', category: 'planning', phase: 'logistics' },
    { id: 't3', task: 'Book the date', leadDays: -20, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' },
  ],
};
const seed = (page, ev, theme) => page.addInitScript(([e, t]) => {
  try { localStorage.setItem('ngw-theme', t); } catch { /* private */ }
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
  localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, [ev, theme]);
const bodyLum = (page) => page.evaluate(() => {
  const m = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g).map(Number);
  return Math.round(((0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255) * 1000) / 1000;
});
const themeTook = async (page, theme) => {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  const lum = await bodyLum(page);
  if (theme === 'light') expect(lum, 'a light page paints a light ground').toBeGreaterThan(0.6); else expect(lum, 'a dark page paints a dark ground').toBeLessThan(0.4);
  return lum;
};
const boot = async (page, vp, theme) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.emulateMedia({ colorScheme: theme });
  await seed(page, EV, theme);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Calls to make'); await sheetSettled(page);
  await expect(page.locator('[data-neu-calls]')).toBeVisible({ timeout: 15_000 });
  return themeTook(page, theme);
};
const shot = async (page, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + name + '.png' }); };
const rowIds = (page) => page.locator('.neu-calls-row').evaluateAll((els) => els.map((el) => el.dataset.neuCall));
// Visible things that are lit: the one lit key (.neu-af-cta), a lit .neu-key, the page's own action key.
const litKeys = (page) => page.locator('.partpage').evaluate((root) => [...root.querySelectorAll('.neu-af-cta, .neu-key.is-lit, [data-part-action]')]
  .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').map((el) => (el.textContent || '').trim()));
const box = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; });

for (const theme of THEMES) for (const vp of VIEWPORTS) {
  const tag = vp.w + '-' + theme;

  test('Calls option C: the card, the rows, one lit key, measured — ' + tag, async ({ page }) => {
    const lum = await boot(page, vp, theme);
    const card = page.locator('.neu-calls-card[data-next-call]');
    await expect(card).toHaveCount(1);
    const ids = await rowIds(page);
    expect(ids.length, 'every open call is a row').toBeGreaterThanOrEqual(2);
    // THE LEAD CALL IS THE FIRST ROW (owner 12/17/2026): the call in the card on load is row one of Open calls.
    expect(ids[0], 'the card\'s call is the first row').toBe(await card.getAttribute('data-next-call'));

    // ONE LIT KEY on the whole screen, and it is "Go with our pick" (our pick is already chosen).
    const lit = await litKeys(page);
    expect(lit, 'one lit key').toHaveLength(1);
    expect(lit[0]).toBe('Go with our pick');
    // Our pick is chosen with the one selected recipe (aria-checked, nothing else lit): exactly one answer is checked and it is ours.
    await expect(card.locator('[aria-checked="true"]')).toHaveCount(1);
    await expect(card.locator('[aria-checked="true"]')).toHaveAttribute('data-our-pick', 'true');
    // The focused call's own row wears the same recipe (aria-current), once.
    await expect(page.locator('.neu-calls-row[aria-current="true"]')).toHaveCount(1);
    await expect(page.locator('.neu-calls-row[aria-current="true"]')).toHaveAttribute('data-neu-call', (await card.getAttribute('data-next-call')) || '');

    // The old strip and the old "see the rest" are gone.
    await expect(page.locator('.neu-calls-chip, .neu-calls-chips')).toHaveCount(0);
    await expect(page.getByText(/See every other call/i)).toHaveCount(0);
    // The card says no lateness of its own: it is said once, in a row ("N days late", taskLead's wording).
    await expect(card.locator('[data-call-due]')).toHaveCount(0);
    const wasDue = await page.locator('.partpage').evaluate((root) => [...root.querySelectorAll('[data-call-due]')].filter((el) => el.getClientRects().length).map((el) => !!el.closest('.neu-calls-row')));
    expect(wasDue.every(Boolean), 'the late line only inside a row').toBe(true);

    // NO NAME IS CUT BY AN ELLIPSIS: every row's name and status wrap (no nowrap, no text-overflow) and nothing is wider than its box.
    const cut = await page.locator('.neu-calls-row b, .neu-calls-row small, .neu-calls-q, .neu-calls-an b').evaluateAll((els) => els.filter((el) => el.getClientRects().length).map((el) => {
      const s = getComputedStyle(el);
      return { t: el.textContent.trim().slice(0, 40), ell: s.textOverflow === 'ellipsis' || s.whiteSpace === 'nowrap', over: el.scrollWidth > el.clientWidth + 1 };
    }).filter((x) => x.ell || x.over));
    expect(cut, 'names cut off').toEqual([]);
    // Every row has one status line, and the status is one element.
    const noStatus = await page.locator('.neu-calls-row').evaluateAll((els) => els.filter((el) => !el.querySelector('small[data-call-due]')).map((el) => el.textContent.trim().slice(0, 40)));
    expect(noStatus, 'every row says one status line').toEqual([]);

    // TAP TARGETS: rows at least the token (52); everything tappable in the page at least 44.
    const rowH = await page.locator('.neu-calls-row').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
    expect(Math.min(...rowH), 'the shortest row').toBeGreaterThanOrEqual(TOK.size.callRow);
    const small = await page.locator('[data-neu-calls]').evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length)
      .map((el) => ({ who: el.textContent.trim().slice(0, 30), h: Math.round(el.getBoundingClientRect().height) })).filter((x) => x.h < 44));
    expect(small, 'controls under 44 tall').toEqual([]);
    // No sideways scroll anywhere on the page, no text under 12px inside the calls.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
    const tiny = await page.locator('[data-neu-calls]').evaluate((root) => [...root.querySelectorAll('*')].filter((el) => el.getClientRects().length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .map((el) => ({ t: el.textContent.trim().slice(0, 30), px: parseFloat(getComputedStyle(el).fontSize) })).filter((x) => x.px < 12));
    expect(tiny, 'text under 12px').toEqual([]);

    // LAYOUT: from 1280 the list stands beside the card (the token wide), "Then, in order" under the card and Start to finish under the list;
    // below 1280 it all stacks, in the order card, open calls, Start to finish, "Then, in order".
    const c = await box(page, '.neu-calls-card[data-next-call]'), l = await box(page, '[data-calls-open]'), f = await box(page, '[data-neu-calls] [data-vp-path]');
    const hasThen = (await page.locator('.neu-calls-then .psh').count()) > 0;
    expect(hasThen, '"Then, in order" is on this plan, so its place is measured, not skipped').toBe(true);
    if (vp.w >= 1280) {
      expect(l.l, 'the list is beside the card').toBeGreaterThanOrEqual(c.r);
      expect(Math.abs(l.t - c.t), 'they share a top').toBeLessThanOrEqual(2);
      const col = await railColumns(page, vp.w);   // owner 12/26/2026, "Keep new, update tests": the column rule's widths (fixtures.mjs)
      expect(Math.abs(c.w - col.first), 'the card is the first plate (' + c.w + ' vs ' + col.first + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(l.w - col.second), 'the list is the second (' + l.w + ' vs ' + col.second + ')').toBeLessThanOrEqual(0.5);
      expect(Math.abs(c.l - col.left) + Math.abs(l.r - col.right), 'the two fill the frame').toBeLessThanOrEqual(0.5);
      expect(f.t, 'Start to finish is under the list').toBeGreaterThanOrEqual(l.b - 1);
      expect(Math.abs(f.l - l.l)).toBeLessThanOrEqual(1);
      if (hasThen) { const t = await box(page, '.neu-calls-then'); expect(t.t, '"Then, in order" is under the card').toBeGreaterThanOrEqual(c.b); expect(t.l).toBeLessThanOrEqual(c.l + 1); }
    } else {
      expect(l.t, 'the list is under the card').toBeGreaterThanOrEqual(c.b);
      expect(f.t, 'Start to finish is under the list').toBeGreaterThanOrEqual(l.b - 1);
      if (hasThen) { const t = await box(page, '.neu-calls-then'); expect(t.t, '"Then, in order" comes last').toBeGreaterThanOrEqual(f.b - 1); }
      expect(l.w, 'stacked: the list takes the card\'s width').toBeGreaterThanOrEqual(c.w - 1);
    }
    const goBox = await box(page, '[data-calls-go]');
    const counts = await page.locator('.partpage').evaluate((root) => [...root.querySelectorAll('*')].filter((el) => !el.children.length && el.getClientRects().length && /^(\d+ (open|to settle)|\d+ of \d+( done)?|Start to finish · \d+ of \d+ done|\d+ of \d+ settled\..*)$/.test(el.textContent.trim())).map((el) => el.textContent.trim()));
    console.log('CALLS-C-MEASURE ' + JSON.stringify({ tag, theme, lum, rows: ids.length, minRow: Math.min(...rowH), lit, goBottom: goBox.b, fold: vp.h, list: l, card: c, finish: f, counts, tiny: tiny.length, cut: cut.length }));
    await shot(page, 'calls-' + tag);
  });

  test('Calls option C: choosing only chooses; the lit key settles; a row swaps the card and keeps the order — ' + tag, async ({ page }) => {
    await boot(page, vp, theme);
    const card = page.locator('.neu-calls-card[data-next-call]');
    const go = page.locator('[data-calls-go]');
    const before = await rowIds(page);
    const idBefore = await card.getAttribute('data-next-call');
    expect(before[0], 'at load the card\'s call is the first row').toBe(idBefore);
    await expect(go).toHaveText('Go with our pick');
    // Tap an answer that is not our pick: it is chosen, nothing settles, the key reads "Go with this one", still one lit key.
    const other = card.locator('.neu-calls-ans:not([data-our-pick])').first();
    test.skip(!(await other.count()), 'the call has only one answer');
    const otherLabel = await other.getAttribute('data-choice');
    await other.click();
    await expect(other).toHaveAttribute('aria-checked', 'true');
    await expect(card.locator('[aria-checked="true"]')).toHaveCount(1);
    await expect(go).toHaveText('Go with this one');
    expect(await litKeys(page)).toHaveLength(1);
    expect(await rowIds(page), 'nothing settled: the same rows').toEqual(before);
    expect(await card.getAttribute('data-next-call')).toBe(idBefore);
    await shot(page, 'calls-' + vp.w + '-' + theme + '-picked');
    // Tap a row: the card swaps to that call, the list keeps its order, that row is current, and the card starts from ITS pick again.
    const target = before[Math.min(2, before.length - 1)];
    await page.locator('.neu-calls-row[data-neu-call="' + target + '"]').click();
    await expect(page.locator('.neu-calls-card[data-next-call]')).toHaveAttribute('data-next-call', target);
    expect(await rowIds(page), 'the order did not move').toEqual(before);
    await expect(page.locator('.neu-calls-row[aria-current="true"]')).toHaveAttribute('data-neu-call', target);
    await expect(go).toHaveText('Go with our pick');
    expect((await rowIds(page))[0], 'the lead call stays the first row while another is in the card').toBe(idBefore);
    // Back to the first call, choose another answer, settle with the lit key: that call leaves the list, one fewer row.
    await page.locator('.neu-calls-row[data-neu-call="' + idBefore + '"]').click();
    await page.locator('.neu-calls-card .neu-calls-ans:not([data-our-pick])').first().click();
    await expect(go).toHaveText('Go with this one');
    await go.click();
    await expect.poll(async () => (await rowIds(page)).length).toBe(before.length - 1);
    expect(await rowIds(page)).not.toContain(idBefore);
    // Settling removes only that row; the rest are the same calls, and the call now in the card is the first row again.
    const after = await rowIds(page);
    expect([...after].sort(), 'only the settled call left').toEqual(before.filter((x) => x !== idBefore).sort());
    expect(after[0], 'the new card\'s call is the first row').toBe(await page.locator('.neu-calls-card[data-next-call]').getAttribute('data-next-call'));
    expect(otherLabel).toBeTruthy();
  });
}
