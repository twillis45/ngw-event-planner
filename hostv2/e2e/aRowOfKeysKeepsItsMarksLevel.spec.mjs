// A KEY'S MARK STANDS AT THE SAME HEIGHT AS ITS NEIGHBORS', however many lines its words take (12/28/2026). Keys that center
// their contents lifted the mark of every two-line key: Your plan and the sidebar ("Space & helpers", "Make it yours"),
// the settings keys ("Help improve the app") and, at 200% zoom, the dock. Every set of keys is found by its shape (a column
// with a drawing on top), so a new set is checked without being listed here.
import fs from 'node:fs';
import { test, expect, openMenuDoor, exploreTheSample, settled, dateIn } from './fixtures.mjs';
const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

// The kinds of key this was written for. Each one on screen must be among the keys read.
const KINDS = { plan: '.board[data-shell-view="plan"] .yp-row', rail: '.srail-g:has(.srail-prog) > .srail-row', dock: '[data-shell-tabs] .shell-tab', invite: '.ivd-col' };

const keySets = (page) => page.evaluate((kinds) => {
  const rows = new Map();
  for (const b of document.querySelectorAll('button, [role="radio"]')) {
    const cs = getComputedStyle(b); const k = b.getBoundingClientRect(); const mark = b.firstElementChild;
    if (!/flex|grid/.test(cs.display) || (/flex/.test(cs.display) && cs.flexDirection !== 'column') || k.width < 8 || !mark || !mark.matches('svg, [aria-hidden="true"]')) continue;
    // the words: every text run in the key that is drawn (a screen reader's copy is 1px and clipped)
    const words = []; const walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.data.trim() || mark.contains(n) || n.parentElement.getBoundingClientRect().width <= 1) continue;
      const r = document.createRange(); r.selectNodeContents(n); words.push(...r.getClientRects());
    }
    if (!words.length) continue;
    // A set is one ROW: keys side by side under one parent. A list of options stacked in a column is not a row of keys.
    const top = Math.round(k.top);
    if (!rows.has(b.parentElement)) rows.set(b.parentElement, new Map());
    if (!rows.get(b.parentElement).has(top)) rows.get(b.parentElement).set(top, []);
    const set = rows.get(b.parentElement).get(top);
    set.push({ kind: Object.keys(kinds).find((id) => b.matches(kinds[id])) || 'other', name: b.textContent.trim().slice(0, 24), mark: mark.getBoundingClientRect().top - k.top - parseFloat(cs.borderTopWidth), // inside its border: a chosen key's is thicker
      room: k.bottom - Math.max(...words.map((w) => w.bottom)), lines: new Set(words.map((w) => Math.round(w.top))).size });
  }
  const found = [...rows.values()].flatMap((r) => [...r.values()]).filter((s) => s.length > 1);
  const onScreen = (sel) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length && e.getBoundingClientRect().width >= 8);
  return { found, missed: Object.keys(kinds).filter((id) => onScreen(kinds[id]) && !found.some((s) => s.some((x) => x.kind === id))) };
}, KINDS);

const level = ({ found, missed }, where) => {
  expect(missed, `${where}: keys on screen that this check did not read`).toEqual([]);
  for (const set of found) {
    for (const x of set) {
      expect(Math.abs(x.mark - set[0].mark), `${where}: "${x.name}" mark against "${set[0].name}"`).toBeLessThanOrEqual(0.5);
      expect(x.room, `${where}: "${x.name}" words inside the key`).toBeGreaterThanOrEqual(x.kind === 'plan' || x.kind === 'rail' ? TOK.space.keyInX - 0.5 : -0.5);
    }
  }
};

// 188 is a phone at 200% zoom; then phones, the iPad both ways, a laptop and an ultrawide.
for (const [width, height] of [[188, 400], [320, 700], [360, 780], [390, 844], [412, 870], [820, 1180], [1180, 820], [1440, 900], [3440, 1440]]) {
  test(`every row of keys keeps its marks level (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('?neu=1'); await settled(page);
    await exploreTheSample(page);
    const seen = [];
    const check = async (where) => { const sets = await keySets(page); seen.push(...sets.found.flat()); level(sets, where); };
    await check('first screen');
    const plan = page.locator('.shell-tabs .shell-tab:visible', { hasText: 'Your plan' }).or(page.locator('[data-shell-place="plan"]:visible, [data-rail-stage="plan"]:visible')).first();
    if (await plan.count()) { await plan.click(); await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible(); await settled(page); await check('Your plan');
      // UPDATED 12/30/2026: "Space & helpers", the key that wrapped, is now "Gear" and "Helpers" (owner 12/28). With no key wrapped, one plan key
      // wears those words again so two lines are still measured beside one.
      if (!seen.some((x) => x.kind !== 'other' && x.lines > 1)) {
        await page.locator('.board[data-shell-view="plan"] .yp-row', { hasText: 'Helpers' }).first().evaluate((key) => {
          const walk = document.createTreeWalker(key, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.data.trim() === 'Helpers') n.data = 'Space & helpers';   // the drawn word and the screen reader's
        });
        await check('Your plan, a two-line name');
      }
    }
    // UPDATED 12/31/2026 (owner approved 12/28): at 820 wide only the sidebar is read, and its wrapping row, "Space, seats & helpers",
    // is now "Gear" and "Helpers". With still no key wrapped, one sidebar key wears those words again.
    if (!seen.some((x) => x.kind !== 'other' && x.lines > 1) && await page.locator(KINDS.rail).count()) {
      await page.locator(KINDS.rail, { hasText: 'Helpers' }).first().evaluate((key) => {
        const walk = document.createTreeWalker(key, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.data.trim() === 'Helpers') n.data = 'Space, seats & helpers';
      });
      await check('the sidebar, a two-line name');
    }
    const door = page.locator('[data-settings-key]:visible').first();
    if (await door.count()) await door.click(); else await openMenuDoor(page, 'You & settings');
    await expect(page.locator('[data-set-key]').first()).toBeVisible();
    await check('You & settings');
    // Not vacuous: keys of the kinds above were read, and one of them had wrapped words.
    const keys = seen.filter((x) => x.kind !== 'other');
    expect(keys.length, 'no plan, sidebar or dock key was read').toBeGreaterThan(1);
    expect(Math.max(...keys.map((x) => x.lines)), 'no key wrapped, so nothing was proven').toBeGreaterThan(1);
  });
}

// The day before, some keys also say why they are lit: a third line, in the same row as keys without one.
for (const [width, height] of [[360, 780], [390, 844], [412, 870], [1180, 820]]) {
  test(`a key that says why stands level with one that does not (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-last-event', 'test-day-before-vendors');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    });
    await page.goto('?elegant=1&parts=new&shell=new&neu=1');
    await page.locator('.shell-tabs .shell-tab:visible', { hasText: 'Your plan' }).or(page.locator('[data-shell-place="plan"]:visible, [data-rail-stage="plan"]:visible')).first().click();
    await expect(page.locator('.neu-yp-why').first()).toBeVisible();
    await page.waitForTimeout(800);
    level(await keySets(page), 'the day before');
  });
}

// The invite's color and paper keys are a mark over a name too, and the names run to two lines.
const SUPPER = { id: 'keys-invite', name: 'Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  rsvpCode: 'keys-invite-code-0001', hostName: 'Dana Lane', vendors: [], budget: [], timeline: [], guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }] };
for (const [width, height] of [[360, 780], [390, 844], [1180, 820]]) {
  test(`the invite's color keys keep their marks level (${width}x${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
    await page.addInitScript((e) => {
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, SUPPER);
    await page.goto('?elegant=1&parts=old&neu=1&open=invite'); await settled(page); // the sheet that holds these keys
    await expect(page.locator('#sheet-title')).toHaveText('Invite page');
    await expect(page.locator('.ivd-col').first()).toBeVisible();
    await settled(page);
    level(await keySets(page), 'the invite design');
  });
}
