// ─── NEXT STEP AND THE SIDEBAR ON A DESKTOP AND AN IPAD HELD SIDEWAYS, IN THE DEPTH LOOK (?neu=1; canvas NV1-D, NV1-IL) ──────────
// Owner, 12/12/2026: "some of desktop basic layout is a reskin. look at menu and plan" and "for desktop you should be referencing the
// desktop renders in canvas". NV1-D (1440x900) and NV1-IL (1180x820) are not the phone's question page between a sidebar and a rail:
// a segmented bar of the plan's parts, ONE plate (the part, the sentence, a line, the one lit key, its key hint), the tile of what is
// waiting on others, then "Then, in order" as a carved list, and the Calendar's rail on the right. The sidebar is the plan's name and
// date as a quiet caption, the four places, a rule, and "Your plan" over the keys.
// Every number is read from neuTokens.json (the canvas's own sizes) and measured in a real browser at the board's viewport. Screens are
// saved to review-shots/desk-next/ and read. Made-up plans only (@example.com).
import fs from 'node:fs';
import { test, expect, settled, dateIn, pinToday, covered, layoutSettled } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-next/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
// THE CLOCK IS PINNED TO A DAY WITHOUT A PRICE PREMIUM, AND THE LATE COUNT IS EXACT (12/22/2026). The plan was made 10/01 and has no timeline rows.
// Since 71c9e5bbb (12/18, owner) the Calendar counts an unanswered call as late, and taskWasReachable (src/lib/taskLead.js) calls a step late
// when the plan existed when its window closed: all of the cookout's calls are late 4 days out (5 since 1/2/2027, owner: "Game on?" is a note, and a note is never late). The old "1 late" premise predates 71c9e5bbb.
// The pin is NOT a fix for the plate: on the real clock dateIn(4) lands in Christmas week (12/22-26, +25% price factor, src/lib/estimatorFactors.js:122),
// the budget ask moves ($400 to $500) and carries an extra "Christmas week prices" line, and the plate overflows the column by 10px (801 vs 791 at
// 1180, 877 vs 867 at 1440). That is a separate product finding, not covered by a cell here.
const TODAY = '2026-12-14';
const LATE = 5;
const BASE = { id: 'e2e-desk-next', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4, TODAY), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
// the plan asks "How much do you want to spend?" (a question with answers) ...
const ASK = BASE;
// ... or, with the budget set, asks the next decision ("Who is running the grill?")
const STEP = { ...BASE, totalBudget: 700, dietaryNoted: true, allergiesNoted: true, foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle' } };
const D = { name: '1440x900', width: 1440, height: 900, k: 'D' }, IL = { name: '1180x820', width: 1180, height: 820, k: 'IL' };

const boot = async (page, vp, ev) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await pinToday(page, TODAY);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 15_000 });
  await page.waitForTimeout(600);
};
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const css = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p], prop);
const small = (page, scope) => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href]')].filter((el) => el.getClientRects().length && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 1 && c.h > 1 && (c.h < 44 || c.w < 44)));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const T = (grp, name, k) => TOK[grp][name + (k || '')];
const px = (n) => n + 'px';

for (const vp of [D, IL]) {
  const k = vp.k;
  test('Next step at ' + vp.name + ' is the parts bar, one plate with its question, the waiting tile and a carved "Then" list', async ({ page }) => {
    await boot(page, vp, ASK);
    const board = '.board[data-shell-view="next"]';
    // ── the segmented bar of the plan's parts, then its line (opens What's counted) ──
    const prog = page.locator('[data-dn-prog]');
    await expect(prog).toBeVisible();
    const segs = prog.locator('[data-dn-seg]');
    const n = await segs.count();
    expect(n, 'one segment per plan part').toBeGreaterThanOrEqual(5);
    expect(await segs.evaluateAll((els) => els.map((e) => e.getAttribute('data-state'))).then((a) => a.filter((s) => s === 'now').length), 'one part is lit').toBe(1);
    for (const st of ['done', 'open', 'now']) {
      const one = prog.locator('[data-dn-seg][data-state="' + st + '"]').first();
      if (await one.count()) expect(Math.round((await rect(one)).h), 'segment ' + st).toBe(T('size', { done: 'dnSegDone', open: 'dnSegOpen', now: 'dnSegNow' }[st]));
    }
    expect(await css(segs.first(), 'borderTopLeftRadius')).toBe(px(TOK.radius.dnSeg));
    const s0 = await rect(segs.nth(0)), s1 = await rect(segs.nth(1));
    expect(Math.round(s1.x - s0.right), 'segments 8px apart').toBe(TOK.space.gapTight);
    const line = prog.locator('[data-dn-prog-line]');
    await expect(line).toHaveText(/^Plan parts · (?:\d+ of \d+ basics set|All \d+ set)(?: · .+)? · What’s counted/);
    expect(await css(line, 'fontSize')).toBe(px(TOK.type.body));
    const rib = await page.evaluate(() => document.querySelectorAll('[data-dn-seg]').length);
    expect(rib).toBe(n);
    // ── the plate: the part, the sentence, a line, the lit key ──
    const plate = page.locator(board + ' > .hero > .escreen');
    const pr = await rect(plate);
    expect(await css(plate, 'borderTopLeftRadius')).toBe(px(TOK.radius.hero));
    // the plate's top holds its own padding, the screen's name line (--neu-sn-h, read where neu-panel-top.css defines it, resolved by a probe) and the
    // parts bar, which lies inside the plate (owner 12/26/2026, "Keep new, update tests")
    const snH = await plate.evaluate((el) => { if (!el.hasAttribute('data-sn-host')) return 0; const p = document.createElement('div'); p.style.cssText = 'position:absolute;visibility:hidden;height:var(--neu-sn-h)'; el.appendChild(p); const h = p.getBoundingClientRect().height; p.remove(); return h; });
    expect(snH, 'the screen name has its line').toBeGreaterThan(0);
    expect(await css(plate, 'paddingTop')).toBe(px(TOK.space.pad + snH + TOK.size.dnSegBox + TOK.size.tap));
    expect(await css(plate, 'paddingLeft')).toBe(px(TOK.space['dnPlateX' + k]));
    // with the name line the plate gives its foot up the same room (neu-dn.css: stack on the desktop, dnTight on the iPad held sideways), so the lit key stays inside the column
    expect(await css(plate, 'paddingBottom')).toBe(px(snH ? TOK.space[k === 'D' ? 'stack' : 'dnTight'] : TOK.space['dnPlateBot' + k]));
    expect(await css(plate, 'textAlign')).toBe('center');
    expect(await css(plate, 'boxShadow')).not.toBe('none');
    const kick = page.locator('[data-dn-kicker]');
    await expect(kick).toBeVisible();
    await expect(kick).toContainText(/Budget/);
    expect(await css(kick, 'fontSize')).toBe(px(TOK.type.sub));
    const ask = page.locator(board + ' .escreen .ask').first();
    expect(await css(ask, 'fontSize')).toBe(px(TOK.type['dnAsk' + k]));
    expect(await css(ask, 'fontWeight')).toBe('800');
    expect(await css(page.locator(board + ' .escreen .truth').first(), 'fontSize')).toBe(px(TOK.type.dnSub));
    const key = page.locator(board + ' .escreen .cta').first();
    const kr = await rect(key);
    expect(Math.round(kr.h)).toBeGreaterThanOrEqual(TOK.size.cta);
    expect(kr.w).toBeLessThanOrEqual(TOK.size['dnKey' + k] + 1);
    expect(Math.abs((kr.x + kr.w / 2) - (pr.x + pr.w / 2)), 'the lit key is centered in the plate').toBeLessThan(2);
    expect(await page.locator(board + ' .escreen .cta:visible').count(), 'ONE lit key in the plate').toBe(1);
    // the key hints are said where the board says them (the desktop): "does it" for the lit key, "later" only for a step that can be set aside
    const hint = page.locator('[data-dn-keys]');
    if (vp.k === 'D') {
      await expect(hint).toBeVisible(); await expect(hint).toContainText('does it'); await expect(hint).toContainText('later');
      expect(Math.round((await rect(page.locator('[data-dn-keys] kbd').first())).h)).toBe(TOK.size.dnKbdH);
      expect(Math.round((await rect(page.locator('[data-dn-hint="later"]'))).h), 'the later key is a real target').toBeGreaterThanOrEqual(TOK.size.tap);
    } else await expect(hint).toBeHidden();
    // the whole plate is on the screen, its foot and the lit key's glow included (nothing clipped by the column)
    const appBox = await rect(page.locator('.app').first());
    expect(pr.bottom, 'the plate ends inside the column').toBeLessThanOrEqual(appBox.bottom - 1);
    expect(await key.evaluate((el) => { let e = el.parentElement; while (e && !e.matches('.escreen')) { const c = getComputedStyle(e); if (c.overflowY !== 'visible') return c.overflowY; e = e.parentElement; } return 'visible'; }), 'nothing between the key and the plate clips it').toBe('visible');
    // the two tiles: a count from the plan's own readers each, side by side; 0 is said as 0, never hidden
    const tile = page.locator('[data-dn-tile="waiting"]'), sess = page.locator('[data-dn-tile="session"]');
    await expect(tile).toBeVisible(); await expect(sess).toBeVisible();
    await expect(tile).toContainText('Waiting on others');
    await expect(tile.locator('[data-dn-tile-n]')).toHaveText('5');
    await expect(tile).toContainText('replies');
    await expect(sess).toContainText('Today’s session');
    await expect(sess.locator('[data-dn-tile-n]')).toHaveText('0');
    // this seed has LATE late calls, so the tile says it ("nothing due today" over a late row was the hero-honesty audit's R2), and the rail's today bead says the same number
    await expect(sess).toHaveText(new RegExp('^Today’s session\\s*0\\s*' + LATE + ' late(, opens Calls to make)?\\s*$')); // exact: toContainText('1 late') also passed '11 late'
    await expect(page.locator('.neu-rail-b.is-today .neu-rail-late'), 'the rail’s today bead says the tile’s count').toHaveText(LATE + ' late');
    await expect(sess).not.toContainText('nothing due today');
    const sr = await rect(sess);
    expect(Math.abs((await rect(tile)).y - sr.y), 'side by side').toBeLessThan(2);
    expect(Math.round((await rect(tile)).x - sr.right), 'the gap between tiles').toBe(TOK.space.gap);
    const tr = await rect(tile);
    expect(Math.round(tr.h)).toBeGreaterThanOrEqual(TOK.size.dnTile);
    expect(await css(tile, 'borderTopLeftRadius')).toBe(px(TOK.radius.keyBig));
    expect(await css(tile.locator('[data-dn-tile-t]'), 'fontSize')).toBe(px(TOK.type.dnTileT));
    expect(await css(tile.locator('[data-dn-tile-n]'), 'fontSize')).toBe(px(TOK.type.dnTileN));
    // ── "Then, in order": the label, then a carved list, a light per step, a chevron ──
    const then = page.locator(board + ' .then-fold');
    const list = then.locator('.ef-list');
    await expect(list).toBeVisible();
    expect(await css(list, 'borderTopLeftRadius')).toBe(px(TOK.radius.group));
    expect(await css(list, 'paddingTop')).toBe(px(TOK.space.dnListY));
    expect(await css(list, 'paddingLeft')).toBe(px(TOK.space.dnListX));
    expect(await css(list, 'boxShadow')).toContain('inset');
    const rows = list.locator('.ef-row');
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
    expect(Math.round((await rect(rows.first())).h)).toBeGreaterThanOrEqual(TOK.size.rowList);
    expect(await css(then.locator('.ef-sect').first(), 'fontSize')).toBe(px(TOK.type.note));
    const led = await rows.first().evaluate((el) => { const s = getComputedStyle(el, '::before'); return { w: s.width, h: s.height, radius: s.borderTopLeftRadius, bg: s.backgroundColor }; });
    expect(led.w).toBe(px(TOK.dot.mark.size)); expect(led.h).toBe(px(TOK.dot.mark.size));   // the row's light is a status mark (owner 12/29/2026)
    expect(await rows.first().locator('svg').count(), 'a chevron').toBeGreaterThan(0);
    // ── the order down the column, and the column's width ──
    const progR = await rect(prog), tileR = await rect(tile), thenR = await rect(then);
    // the parts bar is the plate's first row, under the screen's name, inside the plate's padding (owner 12/26/2026, "Keep new, update tests")
    expect(Math.abs(progR.y - (pr.y + TOK.space.pad + snH)), 'bar under the name line').toBeLessThanOrEqual(0.5);
    expect(Math.abs(progR.x - (pr.x + TOK.space.pad)) + Math.abs(progR.right - (pr.right - TOK.space.pad)), 'bar inside the plate’s padding').toBeLessThanOrEqual(1);
    expect(Math.abs(progR.h - (TOK.size.dnSegBox + TOK.size.tap)), 'bar height').toBeLessThanOrEqual(0.5);
    expect((await rect(page.locator(board + ' .escreen .ask').first())).y, 'the question starts under the bar').toBeGreaterThanOrEqual(progR.bottom - 0.5);
    expect(pr.bottom, 'plate above tile').toBeLessThanOrEqual(tileR.y + 1);
    expect(tileR.bottom, 'tile above Then').toBeLessThanOrEqual(thenR.y + 1);
    expect(Math.round(tileR.y - pr.bottom), 'the board’s gap between blocks').toBe(TOK.space['dnMainGap' + k]);
    expect(pr.w).toBeLessThanOrEqual(TOK.size.mainMax + 1);
    expect(Math.abs((await rect(sess)).x - pr.x) + Math.abs(tileR.right - pr.right), 'the two tiles as wide as the plate').toBeLessThan(2);
    // ── nothing is covered, nothing under 44px, one lit key on the screen, the rail still stands ──
    expect(await noSideScroll(page)).toBe(true);
    expect(await covered(page, board + ' > .hero'), 'nothing covers the plate or the list').toEqual([]);
    expect(await small(page, board + ' > .hero'), 'controls under 44px').toEqual([]);
    expect(await small(page, '[data-dn-prog]'), 'the bar’s line is a 44px door').toEqual([]);
    await expect(page.locator('#neu-vp-rail')).toBeVisible();
    expect.soft(await neuAudit(page, board + ' > .hero > .escreen'), 'neumorphism standards on the plate').toEqual([]);
    await page.screenshot({ path: SHOTS + 'next-ask-' + vp.name + '.png' });
    // the line is the door to What's counted, as it was
    await line.click();
    await expect(line).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#whats-counted.open')).toBeVisible();
    await page.screenshot({ path: SHOTS + 'next-ask-' + vp.name + '-counted.png' });
  });
}

// THE LATE TILE OPENS WHERE THE LATE CALLS ARE RESOLVED (owner 12/22/2026 10:45 PM, "Yes, retarget it"). The tile's late number is the Calendar's
// (neuMode.lateItems); when every one of those rows is a call (the cookout's six unanswered calls since 71c9e5bbb) "Your checklist" shows none of
// them, so the tile opens Calls to make, where each is a row marked late and one tap on "Go with our pick" resolves the lead.
test('the late tile opens Calls to make: the same number of late rows, the lead is late, one tap resolves one (1440x900)', async ({ page }) => {
  test.setTimeout(90_000);
  await boot(page, D, ASK);
  const late = page.locator('[data-dn-tile="session"] button.neu-ref');
  await expect(late).toHaveAttribute('data-ref', 'decisions');
  await expect(late).toHaveText(new RegExp('^' + LATE + ' late, opens Calls to make$'));
  await late.click();
  await expect(page.locator('[data-neu-calls]')).toBeVisible({ timeout: 8000 });
  const lateRows = page.locator('[data-neu-call][data-state="late"]');
  await expect(lateRows, 'the board lists as many late calls as the tile counted').toHaveCount(LATE);
  const first = page.locator('[data-neu-call]').first();
  await expect(first, 'the lead call is a late one').toHaveAttribute('data-state', 'late');
  await expect(page.locator('[data-next-call]'), 'and it is the one in the card').toHaveAttribute('data-next-call', (await first.getAttribute('data-neu-call')) || '');
  await page.screenshot({ path: SHOTS + 'late-tile-calls-board.png' });
  await page.locator('[data-calls-go]').click();
  await expect(lateRows, 'one tap on "Go with our pick" leaves one fewer late call').toHaveCount(LATE - 1);
});
// Owner, 12/26/2026: only steps go to the checklist, only calls to Calls to make; a mix is on neither page, so the Calendar holds it.
test('late steps and calls together: the late tile opens the Calendar, which lists every one (1440x900)', async ({ page }) => {
  test.setTimeout(90_000);
  await boot(page, D, { ...ASK, id: 'e2e-desk-next-mixed', timeline: [{ id: 't-late', week: 'Late', task: 'Order the flowers', done: false, due: dateIn(-5, TODAY) }] });
  const late = page.locator('[data-dn-tile="session"] button.neu-ref');
  await expect(late).toHaveAttribute('data-ref', 'late');
  await expect(late).toContainText('opens Calendar');
  const n = Number((await late.innerText()).match(/^(\d+) late/)[1]);
  expect(n, 'the late rows now hold steps as well as the six calls').toBeGreaterThan(LATE);
  await late.click();
  await expect(page.locator('[data-calendar] [data-cal-late] .cal-item'), 'the Calendar lists as many late rows as the tile counted').toHaveCount(n, { timeout: 8000 });
  await expect(page.locator('[data-neu-calls]')).toHaveCount(0);
});

test('the plate holds a decision too, with one lit key (1440x900)', async ({ page }) => {
  await boot(page, D, STEP);
  const plate = page.locator('.board[data-shell-view="next"] > .hero > .escreen');
  await expect(plate.locator('.ask')).toHaveText('Who is running the grill?');
  // the plan ties no part to this question (a bundle of decisions), so the plate names none: a part is never guessed
  await expect(page.locator('[data-dn-kicker]')).toHaveCount(0);
  await expect(plate.locator('.decopt')).toHaveCount(3);
  expect(await plate.locator('.cta:visible').count(), 'ONE lit key').toBe(1);
  const pr = await rect(plate), kr = await rect(plate.locator('.cta').first());
  expect(kr.x, 'inside the plate').toBeGreaterThan(pr.x); expect(kr.right).toBeLessThan(pr.right);
  expect(await covered(page, '.board[data-shell-view="next"] > .hero'), 'nothing covers it').toEqual([]);
  await page.screenshot({ path: SHOTS + 'next-decision-1440x900.png' });
});

// ── THE KEY: Enter does what the lit key does, and never while typing or under a sheet ──
test('Enter does what the lit key does, and nothing while she types or a sheet is open', async ({ page }) => {
  await boot(page, D, ASK);
  const ask = page.locator('.board[data-shell-view="next"] .escreen .ask');
  await expect(ask).toHaveText(/How much do you want to spend/);
  // typing in a field: Enter belongs to the field
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'zz-typing'; document.body.appendChild(i); i.focus(); });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await expect(ask).toHaveText(/How much do you want to spend/);
  await page.evaluate(() => document.getElementById('zz-typing').remove());
  // a sheet on top owns Enter
  await page.locator('[data-vp-rail-open]').click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-calendar]')).toHaveCount(0, { timeout: 8000 });
  await expect(ask).toHaveText(/How much do you want to spend/);
  // from nowhere in particular: it does the lit key (Plan with $700), and the plan has moved on
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Enter');
  await expect(ask).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].totalBudget);
  expect(saved, 'the budget was really set').toBe(700);
});

test('Enter on a picked answer confirms it, as the lit key under it does', async ({ page }) => {
  await boot(page, D, ASK);
  const opt = page.locator('.board[data-shell-view="next"] .optrow').nth(1);
  await opt.click();
  await expect(opt).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Enter');
  await expect(page.locator('.board[data-shell-view="next"] .escreen .ask')).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].totalBudget);
  expect(saved, 'the picked amount, not the default').toBe(400);
});

// ── SAFARI: Enter must not depend on which element holds DOM focus ──
// Cause (measured in WebKit): neuPress.js's haptic tap (no navigator.vibrate outside Chromium/Android) clicks a hidden
// native switch, and WebKit leaves keyboard focus on that INPUT. NeuDnKeys then read "a field has focus" and ignored Enter.
const NEXT_ASK = '.board[data-shell-view="next"] .escreen .ask';
const savedBudget = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].totalBudget);
const pickSecond = async (page) => {
  const opt = page.locator('.board[data-shell-view="next"] .optrow').nth(1);
  await opt.click();
  await expect(opt).toHaveAttribute('aria-checked', 'true');
};

test('after a click on an answer, no hidden field is left holding the keyboard', async ({ page }) => {
  await boot(page, D, ASK);
  await pickSecond(page);
  const held = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? a.tagName + (a.closest('[data-neu-press-tap]') ? '[neu-press-tap]' : '') : 'BODY'; });
  expect(held, 'focus is on the answer, or nowhere; never on a hidden input').not.toMatch(/^INPUT/);
});

test('Enter confirms the picked answer when focus is nowhere in particular (body)', async ({ page }) => {
  await boot(page, D, ASK);
  await pickSecond(page);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('Enter');
  await expect(page.locator(NEXT_ASK)).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  expect(await savedBudget(page), 'the picked amount').toBe(400);
});

test('Enter confirms the picked answer when the haptic tap switch holds focus (what WebKit leaves behind)', async ({ page }) => {
  await boot(page, D, ASK);
  await pickSecond(page);
  // the exact node neuPress.js makes, focused the way WebKit leaves it
  await page.evaluate(() => {
    document.querySelectorAll('[data-neu-press-tap]').forEach((n) => n.remove());
    const l = document.createElement('label'); l.dataset.neuPressTap = ''; l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.appendChild(i);
    document.body.appendChild(l); i.focus();
  });
  await page.keyboard.press('Enter');
  await expect(page.locator(NEXT_ASK)).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  expect(await savedBudget(page), 'the picked amount').toBe(400);
});

test('a typed amount wins over the picked answer: Enter in the field plans what she typed, never the picked $400', async ({ page }) => {
  await boot(page, D, ASK);
  await pickSecond(page);                                   // picked $400 ...
  await page.locator('.board[data-shell-view="next"] .optrow').last().click();   // ... then "A different amount"
  const dial = page.locator('[data-neu-budget-dial]');
  await expect(dial).toBeVisible({ timeout: 8000 });
  await dial.locator('.neu-bd-mid').first().click();        // tap to type
  const field = dial.locator('input.neu-bd-in');
  await field.fill('850');
  await page.keyboard.press('Enter');                        // Enter in the field: takes what she typed (as today)
  await expect(page.locator(NEXT_ASK)).not.toHaveText(/How much do you want to spend|Set your budget/, { timeout: 8000 });
  expect(await savedBudget(page), 'the typed amount, never the picked one').toBe(850);
});

test('the other window-level keys still work after a click: "/" opens search, Escape closes it (same hidden-switch focus)', async ({ page }) => {
  await boot(page, D, ASK);
  await pickSecond(page);
  const palette = page.locator('[role="dialog"] input, .palette input, [data-palette] input').first();
  await page.keyboard.press('/');
  await expect(palette).toBeVisible({ timeout: 8000 });
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden({ timeout: 8000 });
});

test('on a touch screen the lit key works by tap (no keyboard needed)', async ({ page, hasTouch }) => {
  await boot(page, { name: '390x844', width: 390, height: 844, k: 'M' }, ASK);
  const opt = page.locator('.board[data-shell-view="next"] .optrow').nth(1);
  if (hasTouch) await opt.tap(); else await opt.click();
  await expect(opt).toHaveAttribute('aria-checked', 'true');
  const key = page.locator('[data-budget-plan]');
  if (hasTouch) await key.tap(); else await key.click();
  await expect(page.locator(NEXT_ASK)).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  expect(await savedBudget(page), 'the picked amount').toBe(400);
});

// ── THE SIDEBAR: the board's caption, the four places, a rule, Your plan over the keys; every door still there ──
for (const vp of [D, IL]) {
  test('the sidebar at ' + vp.name + ' is the board’s: a caption, four places, a rule, no heading over the keys, and every door kept', async ({ page }) => {
    await boot(page, vp, ASK);
    const side = page.locator('.srail[data-shell-side]');
    const cap = page.locator('[data-shell-plan]');
    // the plan's name and date on ONE quiet line (the board's caption), still the door to her plans
    await expect(cap).toContainText('Todd’s Winter Cookout');
    await expect(cap).toContainText(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b,? [A-Z][a-z]{2} \d{1,2}/);
    const capText = await cap.locator('.srail-l').first();
    expect(await css(capText, 'fontSize'), 'the caption is the board’s 12px note').toBe(px(TOK.type.note));
    const nameBox = await rect(cap.locator('#side-plan-name')), whenBox = await rect(cap.locator('#side-plan-when'));
    expect(Math.abs(nameBox.y - whenBox.y), 'name and date share one line').toBeLessThan(6);
    expect(await cap.locator('.srail-l b').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'the whole name shows').toBe(true);
    expect(Math.round((await rect(cap)).h)).toBeGreaterThanOrEqual(TOK.size.tap);
    // Search: kept, the quietest place the board leaves (a quiet door at the foot, above Feeling stuck?), its shortcut said and working
    const find = page.locator('[data-shell-search]');
    const fr = await rect(find), cr = await rect(cap);
    expect(Math.round(fr.h)).toBeGreaterThanOrEqual(TOK.size.tap);
    expect(fr.y, 'at the foot, not at the head').toBeGreaterThan(cr.y + 300);
    expect(await css(find.locator('.srail-l'), 'fontSize')).toBe(px(TOK.type.note));
    await expect(find.locator('.srail-kbd')).toHaveText('⌘K');
    expect(await find.getAttribute('title')).toContain('⌘K');
    await find.click();
    await expect(page.locator('[role="dialog"] input, .palette input, [data-palette] input').first()).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await page.keyboard.press('/');
    await expect(page.locator('[role="dialog"] input, .palette input, [data-palette] input').first()).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    // the plan's switcher: the caption opens her plans
    await cap.click();
    await expect(page.locator('.sheet, [data-sheet], [role="dialog"]').first()).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // four places, 46px, the open one carved in; then a rule and the keys, with no heading (owner 12/29/2026, "drop the heading")
    const places = page.locator('[data-shell-place]');
    expect(await places.count()).toBe(4);
    const lastPlace = await rect(places.nth(3));
    const keysG = page.locator('.srail-g:has(.srail-prog)');
    expect(await css(keysG, 'borderTopWidth'), 'a rule above the keys').toBe('1px');
    expect((await rect(keysG)).y, 'below the places').toBeGreaterThan(lastPlace.bottom);
    await expect(keysG, 'named for a screen reader').toHaveAttribute('aria-label', 'Your plan');
    await expect(page.locator('[data-side-prog]')).toHaveCount(0);
    await expect(keysG.locator('.srail-t:not(.srail-gt):visible'), 'no visible heading over the keys').toHaveCount(0);
    // Feeling stuck? stays, quiet, at the foot, and opens help
    const stuck = page.locator('[data-shell-row][aria-label="Feeling stuck?"]');
    await expect(stuck).toBeVisible();
    // the foot is a group of doors (Settings was added under Feeling stuck? on 12/13, 5d17d143e; this line dates from 12/12): its LAST row is the one at the card's foot
    const footRows = stuck.locator('xpath=..').locator('[data-shell-row]');
    expect(await footRows.count(), 'the foot holds Feeling stuck? and the door under it').toBeGreaterThan(1);
    const sr = await rect(side), st = await rect(footRows.last());
    expect(sr.bottom - st.bottom, 'at the foot of the card').toBeLessThan(TOK.space.sideInY + 8);
    await stuck.click();
    await expect(page.locator('.sheet, [data-sheet], [role="dialog"]').first()).toBeVisible({ timeout: 8000 });
    await page.keyboard.press('Escape');
    await layoutSettled(page);   // measured 12/24/2026: for ~250 to 500ms after Escape the sheet is still closing and every control reads as covered (hit: html); a sleep of 300 raced it
    expect(await small(page, '.srail[data-shell-side]'), 'controls under 44px in the sidebar').toEqual([]);
    expect(await covered(page, '.srail[data-shell-side]', { reach: true }), 'nothing covers the sidebar, scrolled to each key, and the pinned doors show at rest').toEqual([]);
    await page.screenshot({ path: SHOTS + 'sidebar-' + vp.name + '.png' });
  });
}

test('the phone keeps its own screens: none of this desktop plate is in it (390x844)', async ({ page }) => {
  await boot(page, { name: 'phone', width: 390, height: 844, k: 'P' }, ASK);
  expect(await page.locator('[class*="neu-dn-"], [data-dn-prog], [data-dn-kicker], [data-dn-keys], [data-dn-tile]').count()).toBe(0);
  await expect(page.locator('.ask').first()).toBeVisible();
  await page.screenshot({ path: SHOTS + 'phone-390x844.png' });
});

// ── THE TILES, FROM REAL DATA: a step due today makes the session tile say 1 ──
test('Today’s session counts the steps due today (a step dated today makes it 1)', async ({ page }) => {
  await boot(page, D, { ...ASK, timeline: [{ id: 'dn-t1', task: 'Call the caterer', leadDays: -4 }] });
  const sess = page.locator('[data-dn-tile="session"]');
  await expect(sess.locator('[data-dn-tile-n]')).toHaveText('1');
  await expect(sess).toContainText('due today');
});

// ── L: sets the step aside, as the phone's Set aside does; never while typing or under a sheet ──
test('L sets the step aside and nothing while she types or a sheet is open', async ({ page }) => {
  await boot(page, D, ASK);
  const ask = page.locator('.board[data-shell-view="next"] .escreen .ask');
  await expect(page.locator('[data-dn-hint="later"]')).toBeVisible();
  const snoozed = () => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].snoozed || {}).length);
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'zz-typing'; document.body.appendChild(i); i.focus(); });
  await page.keyboard.press('l');
  await page.waitForTimeout(400);
  expect(await snoozed(), 'a letter typed in a field is only a letter').toBe(0);
  await page.evaluate(() => document.getElementById('zz-typing').remove());
  await page.locator('[data-vp-rail-open]').click();
  await expect(page.locator('[data-calendar]')).toBeVisible({ timeout: 8000 });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('L');
  await page.waitForTimeout(400);
  expect(await snoozed(), 'a sheet on top owns the keyboard').toBe(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-calendar]')).toHaveCount(0, { timeout: 8000 });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await page.keyboard.press('l');
  await expect(ask).not.toHaveText(/How much do you want to spend/, { timeout: 8000 });
  expect(await snoozed(), 'the step was really set aside').toBe(1);
});
