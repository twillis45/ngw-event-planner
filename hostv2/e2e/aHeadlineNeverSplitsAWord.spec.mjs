// A HEADLINE NEVER SPLITS A WORD (owner 12/29/2026, iPad landscape with Calls open: "Confir / m 15 / guest / s?"). The middle pane was
// cut into the two Calls columns at widths where the design stacks them (under 1280), and the headline was told to break anywhere.
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';
import { boot } from './oneColumnRule.mjs';
import { BRUNCH } from './plateSeeds.mjs';

// The owner's case: a count nobody confirmed yet, so the open call is "Confirm 15 guests?".
const EV = { id: 'e2e-headline', name: 'Test Birthday', type: 'Birthday', createdAt: '2026-11-20', date: dateIn(60), startTime: '14:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Anytown', venueState: 'MD', guestMode: 'count', guestEstimate: 15, guestCount: 15, vendors: [], guests: [],
  totalBudget: 600, budget: [], foodChoices: {}, timeline: [] };
const seed = (page, ev, theme) => page.addInitScript(([e, t]) => {
  try { localStorage.setItem('ngw-theme', t); } catch { /* private */ }
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [e.id]: new Date().toISOString() }));
  localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, [ev, theme]);
// The words of every headline on screen that lie on more than one line.
const splitWords = (page) => page.evaluate(() => [...document.querySelectorAll('h1, h2, .neu-calls-q')].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden').flatMap((el) => {
  const out = []; const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) for (const m of n.data.matchAll(/[^\s-]+/g)) {
    const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
    if (new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size > 1) out.push(m[0]);
  }
  return out;
}));

for (const theme of ['light', 'dark']) for (const [w, h] of [[390, 844], [834, 1194], [1024, 768], [1194, 834], [1210, 834], [1280, 800], [1366, 1024], [1440, 900], [1920, 1080]]) {
  test(`Calls open, ${theme} ${w}x${h}: every headline keeps its words whole`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await seed(page, EV, theme);
    await page.goto('?elegant=1&neu=1'); await settled(page);
    const go = page.locator('[data-neu-calm-go]');
    if (await go.count()) await go.first().click();
    await openSectionByName(page, 'Calls to make'); await sheetSettled(page);
    await page.locator('.neu-calls-row:visible', { hasText: 'Confirm 15 guests' }).first().click();
    await expect(page.locator('.neu-calls-q:visible').first()).toContainText('Confirm 15 guests', { timeout: 15_000 });
    // Making the call opens it beside the page (three panes), which is when the middle pane is narrowest.
    await page.locator('.neu-calls-go:visible').first().click(); await sheetSettled(page);
    await expect(page.locator('.neu-calls-q:visible').first()).toContainText('Confirm 15 guests');
    await page.screenshot({ path: `test-results/headline/${theme}-${w}.png`, animations: 'disabled' });
    expect(await splitWords(page)).toEqual([]);
  });
}

// AND STAYS IN ITS CARD (12/31/2026, Guests at 1024x768: "someone?" ran out past the card's right side). A word is never split, so the column
// has to hold its longest word at the size the question is set.
for (const theme of ['light', 'dark']) for (const [w, h] of [[360, 780], [390, 844], [834, 1194], [1024, 768], [1194, 834], [1366, 1024], [1440, 900]]) {
  test(`Guests' question, ${theme} ${w}x${h}: every word stands inside its card`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, baseURL, hasTouch: w < 1400 });
    const page = await ctx.newPage();
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    try {
      await boot(page, { ...BRUNCH, id: 'pe' });   // boot sets dark; light is asked for after it
      if (theme === 'light') { await page.addInitScript(() => localStorage.setItem('ngw-theme', 'light')); await page.goto('?elegant=1&neu=1&theme=light'); await settled(page); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click(); await page.waitForTimeout(700); }
      await openSectionByName(page, 'Guests & invite'); await sheetSettled(page);
      const ask = page.getByText('Can guests bring someone?', { exact: true }).filter({ visible: true }).first(); await expect(ask).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(800);
      // how far the question's words reach past the card's inner sides
      const past = await ask.evaluate((el) => {
        let card = el.parentElement; while (getComputedStyle(card).boxShadow === 'none') card = card.parentElement; const c = getComputedStyle(card); const b = card.getBoundingClientRect();
        const range = document.createRange(); range.selectNodeContents(el);
        return Math.round(Math.max(...[...range.getClientRects()].map((r) => Math.max(r.right - (b.right - parseFloat(c.paddingRight)), b.left + parseFloat(c.paddingLeft) - r.left))));
      });
      await page.screenshot({ path: `test-results/headline/guests-${theme}-${w}.png`, animations: 'disabled' });
      expect(past, 'the words reach no further than the card holds them').toBeLessThanOrEqual(1);
      expect(await splitWords(page)).toEqual([]);
    } finally { await ctx.close(); }
  });
}
