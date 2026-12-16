// ─── THE LIT KEY NAMES THE NEXT WORK, NOT THE CONTAINER (owner 12/16/2026) ───
// On a Team Retreat with a caterer picked, the Food page's one lit key said "Open the food plan" while the real next work was
// "Make the 3 menu calls". Every part page, and every Your plan tile, must light ONE key that says the work.
// The page list is the app's own: every row on Your plan (.yp-row), never a hand list. For each page that has open work
// (a step that is "now", or a question), the one lit key is not a container verb (lib/partPath isContainerLabel), and there is exactly
// one lit key on the screen. A page with no open work lights no key (a raised "Open" key is fine).
// Seeds: a couples trip, a group trip, a retreat with a caterer picked, a cookout, a wedding. Made-up plans only; nothing leaves the page.
// CENSUS_OUT=<file> appends every page's lit key as one JSON line (the dynamic census in docs/audits/2026-12-16_KEY_NAMES_WORK.md).
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';
// The one container test lives in src/lib/partPath.js (a typeless package Node reads as CommonJS), so read its regex from the source: one definition.
const CONTAINER = new RegExp(/const CONTAINER_LABEL = \/(.+)\/(\w*);/.exec(fs.readFileSync(new URL('../../src/lib/partPath.js', import.meta.url), 'utf8')).slice(1, 3).join('\u0000').split('\u0000')[0], 'i');
const isContainerLabel = (l) => CONTAINER.test(String(l || '').trim());

const base = (o) => ({ createdAt: '2026-11-01', vendors: [], guests: [], timeline: [], budget: [], guestCountSource: 'host', ...o });
const guests = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i % 3 === 0 ? 'Pending' : 'Yes', email: 'g' + i + '@example.com' }));
const SEEDS = {
  'couples trip': TRIP_SEEDS['Couples Trip'],
  'group trip': TRIP_SEEDS['Group Trip'],
  'retreat with a caterer': { ...TRIP_SEEDS['Team Retreat'], id: 'e2e-ln-retreat', vendors: [{ id: 'v1', name: 'Blue Ridge Catering', category: 'Caterer', status: 'Booked', cost: 2400, depositAmt: 600, depositPaid: true, email: 'hello@example.com' }] },
  'cookout': base({ id: 'e2e-ln-cookout', name: 'Lee’s cookout', type: 'Backyard BBQ', date: dateIn(12), startTime: '15:00', venueKind: 'home', venue: 'Home', venueAddress: '12 Elm St, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 20, guests: guests(20), totalBudget: 500 }),
  'wedding': base({ id: 'e2e-ln-wedding', name: 'Ana and Ben', type: 'Wedding', date: dateIn(120), startTime: '16:00', venue: 'Elm Court Hall', venueKind: 'venue', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield', venueState: 'VA', guestMode: 'list', guestCount: 80, guests: guests(12), totalBudget: 20000,
    vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 2500, depositPaid: true, depositAmt: 500 }] }),
};

const boot = async (page, w, h, ev) => {
  await page.setViewportSize({ width: w, height: h });
  // Every wait is bounded (measured 12/16/2026: with no bound, one click on a row that leaves the board - the lodging cockpit - waited out the whole test timeout, and the six trip tests died at 180 s with no census past lodging. Bounded, a trip test finishes in under a minute).
  page.setDefaultTimeout(10_000);
  await page.route('**/*', (r) => (r.request().method() !== 'GET' ? r.abort() : r.fallback()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(400);
};
const toPlan = async (page) => {
  await page.locator('[data-shell-place="plan"]:visible, [data-shell-tab="plan"]:visible').first().click();
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
// What the screen lights: every visible lit key, and whether the page has work open.
// ON TOP, NOT JUST IN THE DOM (measured 12/16/2026): at 1440 a part page opens over Your plan, whose plate (and its lit key) stays mounted underneath,
// covered by the page's own panes. A host sees one key; a DOM query sees two. `lit` and `work` keep the raw DOM reading; `litTop` and `workTop`
// keep only what is the topmost thing at its own center (or is off the screen, below the fold), which is what the host can press. The checks read the Top ones.
const read = (page) => page.evaluate(() => {
  const vis = (el) => !!(el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
  const onTop = (el) => {
    const r = el.getBoundingClientRect(); const x = r.x + r.width / 2; const y = r.y + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return true;
    const t = document.elementFromPoint(x, y);
    return !!t && (el === t || el.contains(t) || t.contains(el));
  };
  const text = (el) => el.innerText.replace(/\s+/g, ' ').trim();
  const keys = [...document.querySelectorAll('.neu-af-cta, [data-part-action], [data-budget-plan]')].filter(vis);
  const WORK = '[data-parts-kit] [data-path] [data-state="now"], [data-parts-kit] [data-question], [data-dp-plate] [data-state="now"]';
  const works = [...document.querySelectorAll(WORK)];
  const kit = (document.querySelector('[data-parts-kit]') || {}).getAttribute ? document.querySelector('[data-parts-kit]').getAttribute('data-parts-kit') : null;
  return { lit: [...new Set(keys.map(text).filter(Boolean))], litTop: [...new Set(keys.filter(onTop).map(text).filter(Boolean))], work: works.length > 0, workTop: works.some(onTop), kit };
});

const OUT = process.env.CENSUS_OUT;
// One JSON line per page, written as it is read, so a slow or timed-out family still leaves its census.
const rowsOut = { push: (r) => { if (OUT) fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); } };

for (const [family, ev] of Object.entries(SEEDS)) {
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    test(`${family} at ${w}: every page's one lit key names the work`, async ({ page }) => {
      test.setTimeout(300_000);   // a trip walks 23 rows; the bound above is what ends a stuck wait, this is the margin
      await boot(page, w, h, ev);
      const bad = [];
      // The Next step: its one lit key is the next ask, so it always names work.
      { const hero = await read(page); rowsOut.push({ family, w, row: 'hero', at: 'home', ...hero });
        if (hero.litTop.length > 1) bad.push(`${family} @${w} hero lights ${hero.litTop.length} keys: ${hero.litTop.join(' | ')}`);
        if (hero.litTop[0] && isContainerLabel(hero.litTop[0])) bad.push(`${family} @${w} hero lit key names the container: "${hero.litTop[0]}"`); }
      await toPlan(page);
      const keys = await page.locator('.board[data-shell-view="plan"] .yp-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-yp-section') ? 'section:' + e.getAttribute('data-yp-section') : 'part:' + e.getAttribute('data-yp-part')));
      expect(keys.length, 'the app lists its parts').toBeGreaterThan(3);
      for (const k of keys) {
        // back to Your plan without a reload: close what is open, then the plan place (a reload only when the board is gone)
        await page.keyboard.press('Escape'); await page.waitForTimeout(150);
        if (!(await page.locator('.board[data-shell-view="plan"] .yp-row:visible').count())) {
          // A row that opens its own page (the lodging cockpit) leaves the board behind: start again from the plan's own address, never reload the cockpit.
          await toPlan(page).catch(async () => { await page.goto('?elegant=1&neu=1'); await settled(page); const g = page.locator('[data-neu-calm-go]'); if (await g.count()) await g.first().click().catch(() => {}); await toPlan(page); });
        }
        const sel = '.board[data-shell-view="plan"] ' + (k.startsWith('section:') ? '[data-yp-section="' + k.slice(8) + '"]' : '[data-yp-part="' + k.slice(5) + '"]');
        const row = page.locator(sel).first();
        if (!(await row.count()) || !(await row.isVisible())) continue;
        await row.click().catch(() => {}); await page.waitForTimeout(500);
        const steps = [{ at: 'row', ...(await read(page)) }];
        const dp = page.locator('[data-dp-key]:visible').first();
        if (await dp.count()) { await dp.click().catch(() => {}); await page.waitForTimeout(500); steps.push({ at: 'page', ...(await read(page)) }); }
        for (const s of steps) {
          rowsOut.push({ family, w, row: k, ...s });
          const tag = `${family} @${w} ${k} (${s.at}${s.kit ? ' ' + s.kit : ''})`;
          if (s.litTop.length > 1) bad.push(tag + ' lights ' + s.litTop.length + ' keys: ' + s.litTop.join(' | '));
          if (s.workTop && s.litTop.length === 0) bad.push(tag + ' has open work and no lit key');
          if (s.workTop && s.litTop[0] && isContainerLabel(s.litTop[0])) bad.push(tag + ' lit key names the container: "' + s.litTop[0] + '"');
        }
      }
      expect(bad, 'lit keys that do not name the work').toEqual([]);
    });
  }
}
