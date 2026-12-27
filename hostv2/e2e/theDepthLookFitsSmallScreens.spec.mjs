// ─── THE CALM ENTRY AND THE DOCK AT SMALL AND ZOOMED SIZES (?neu=1; independent reviewer, 12/12/2026) ──────────────────────────────
// 320x568 with a long name, and 188x333 (200% zoom of a 375 phone): the gate's "Open the plan" is reachable, the dock keeps all four
// tabs on screen, and nothing scrolls sideways. Measured as rectangles and a hit test, not looked at. Made-up plan only.
import { test, expect, dateIn, goToStage } from './fixtures.mjs';
import { bootDay } from './theDayParityFixture.mjs';
import { SHOTS, boot, planOf, guestsOf, PNG, ratio } from './a11yKit.mjs';

const LONG = 'Rosa and Marcus’s Twenty-Fifth Anniversary Garden Dinner for Family and Friends';
const AHEAD = () => planOf({ id: 'e2e-a11y-calm', name: LONG, date: dateIn(30), guests: guestsOf(6), guestEstimate: 6 });
const calmReach = (page) => page.evaluate(() => {
  const go = document.querySelector('[data-neu-calm-go]'), calm = document.querySelector('[data-neu-calm]');
  if (!go) return null;
  const r = go.getBoundingClientRect(), c = getComputedStyle(calm);
  return { top: r.top, bottom: r.bottom, vh: window.innerHeight, overflowY: c.overflowY, scrollable: calm.scrollHeight > calm.clientHeight + 1, sideways: document.documentElement.scrollWidth - window.innerWidth };
});

for (const vp of [{ width: 320, height: 568 }, { width: 188, height: 333 }]) {
  test('the calm entry’s Open the plan button is reachable at ' + vp.width + 'x' + vp.height + ' with a long name', async ({ page }) => {
    await boot(page, { vp, plan: AHEAD() });
    await expect(page.locator('[data-neu-calm-go]')).toHaveCount(1);
    await page.waitForTimeout(500);
    const a = await calmReach(page);
    console.log('CALM ' + vp.width + 'x' + vp.height + ' button top ' + Math.round(a.top) + ' bottom ' + Math.round(a.bottom) + ' of ' + a.vh + ', overflowY ' + a.overflowY + ', scrollable ' + a.scrollable + ', sideways ' + a.sideways);
    await page.screenshot({ path: SHOTS + 'calm-' + vp.width + 'x' + vp.height + '.png' });
    const onScreen = a.bottom <= a.vh + 0.5 && a.top >= 0;
    // reachable: on screen as it opens, or the gate scrolls (and one scroll brings it fully on screen and under a thumb)
    if (!onScreen) {
      expect(['auto', 'scroll'], 'the gate scrolls when it is taller than the screen').toContain(a.overflowY);
      expect(a.scrollable).toBe(true);
    }
    await page.locator('[data-neu-calm-go]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const b = await calmReach(page);
    expect(b.top).toBeGreaterThanOrEqual(0); expect(b.bottom).toBeLessThanOrEqual(b.vh + 0.5);
    const hit = await page.evaluate(() => { const g = document.querySelector('[data-neu-calm-go]'), r = g.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && g.contains(e); });
    expect(hit, 'a thumb on the button hits the button').toBe(true);
    if (vp.width === 320) expect(onScreen, 'at 320x568 it is on screen with no scroll').toBe(true);
    expect(b.sideways, 'no sideways scroll').toBeLessThanOrEqual(0);
    await page.locator('[data-neu-calm-go]').click();
    await expect(page.locator('[data-neu-calm]')).toHaveCount(0);
  });
}

for (const w of [188, 195]) {
  test('the dock keeps all four tabs on screen and the page does not scroll sideways at ' + w + 'px', async ({ page }) => {
    await boot(page, { vp: { width: w, height: 333 }, plan: AHEAD() });
    await page.locator('[data-neu-calm-go]').click();
    await expect(page.locator('[data-shell-tabs]')).toBeVisible();
    await page.waitForTimeout(500);
    const m = await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('[data-shell-tab]')].map((t) => { const r = t.getBoundingClientRect(); return { id: t.getAttribute('data-shell-tab'), l: r.left, r: r.right, w: r.width }; });
      const d = document.querySelector('[data-shell-tabs]').getBoundingClientRect();
      const a = document.querySelector('.app');
      return { tabs, dock: { l: d.left, r: d.right }, vw: window.innerWidth, sideways: document.documentElement.scrollWidth - window.innerWidth, appSideways: a ? a.scrollWidth - a.clientWidth : 0 };
    });
    console.log('DOCK ' + w + ' tabs ' + m.tabs.map((t) => t.id + ' ' + Math.round(t.l) + '-' + Math.round(t.r)).join(', ') + ' dock ' + Math.round(m.dock.l) + '-' + Math.round(m.dock.r) + ' vw ' + m.vw + ' sideways ' + m.sideways + ' app ' + m.appSideways);
    await page.screenshot({ path: SHOTS + 'dock-' + w + '.png' });
    expect(m.tabs.length).toBe(4);
    for (const t of m.tabs) { expect(t.l, t.id + ' starts on screen').toBeGreaterThanOrEqual(-0.5); expect(t.r, t.id + ' ends on screen').toBeLessThanOrEqual(m.vw + 0.5); }
    expect(m.sideways, 'the page scrolls sideways').toBeLessThanOrEqual(0);
    expect(m.appSideways, 'the board scrolls sideways').toBeLessThanOrEqual(0);
  });
}

// ─── THE FAINT FINE PRINT CLEARS 4.5:1 IN LIGHT (reviewer 12/12: 4.49) ──────────────────────────────────────────────────────────────────
// Every visible text element whose colour is the faint / dim / hint token, on each of four places: its text is hidden, the pixels under
// its box are read, and the ratio is the token against the darkest and the lightest of them.
const faintScan = async (page, want) => {
  let worst = 99, worstWhat = '', n = 0;
  const els = await page.evaluate((w) => {
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (![...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 1) continue;
      const rgb = (cs.color.match(/[\d.]+/g) || []).slice(0, 3).map(Number).join(',');
      const r = el.getBoundingClientRect(); if (!w.includes(rgb) || r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight - 4 || r.left < 0) continue;
      el.setAttribute('data-ax-probe', String(out.length));
      out.push({ i: out.length, tag: el.tagName + '.' + String(el.className).slice(0, 24), text: el.textContent.trim().slice(0, 30), rgb: rgb.split(',').map(Number), l: r.left, t: r.top, w: r.width, h: r.height });
    }
    return out;
  }, [...want]);
  for (const e of els.slice(0, 30)) {
    // each line is brought into the visible part of its page before its pixels are read, and must be what is drawn there: a line scrolled below the
    // scroller's edge, or under a notice, was read as blank page or as the notice, whatever it sat on (12/27/2026)
    const seen = await page.evaluate((i) => { const el = document.querySelector('[data-ax-probe="' + i + '"]'); el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); el.dataset.axc = el.style.color; el.style.color = 'transparent'; return { l: r.left, t: r.top, w: r.width, h: r.height, reached: !!t && (t === el || el.contains(t) || t.contains(el)) }; }, e.i);
    expect(seen.reached, 'on screen where it is read: ' + e.tag + ' "' + e.text + '"').toBe(true);
    Object.assign(e, seen);
    const vw = await page.evaluate(() => innerWidth);
    const png = PNG.sync.read(await page.screenshot({ clip: { x: e.l, y: e.t, width: Math.max(1, Math.min(e.w, vw - e.l - 1)), height: Math.max(1, Math.min(e.h, 840 - e.t)) } }));
    await page.evaluate((i) => { const el = document.querySelector('[data-ax-probe="' + i + '"]'); el.style.color = el.dataset.axc || ''; }, e.i);
    let low = 99;
    for (let q = 0; q < png.data.length; q += 4) low = Math.min(low, ratio(e.rgb, [png.data[q], png.data[q + 1], png.data[q + 2]]));
    n++; if (low < worst) { worst = low; worstWhat = e.tag + ' "' + e.text + '"'; }
  }
  await page.evaluate(() => document.querySelectorAll('[data-ax-probe]').forEach((el) => el.removeAttribute('data-ax-probe')));
  return { n, worst, worstWhat };
};
const faintTokens = async (page) => {
  const toks = await page.evaluate(() => { const s = getComputedStyle(document.documentElement); return ['--neu-c-faint', '--neu-c-dim', '--neu-c-hint'].map((k) => s.getPropertyValue(k).trim()); });
  return new Set(toks.filter(Boolean).map((t) => [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16)).join(',')));
};
test('light faint fine print is at least 4.5:1 on what it sits on', async ({ page }) => {
  await boot(page, { vp: { width: 390, height: 844 }, theme: 'light', plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  const want = await faintTokens(page);
  let n = 0, worst = 99, what = '';
  for (const id of ['next', 'plan', 'day', 'after']) {
    await page.locator('[data-shell-tab="' + id + '"]').click();
    await page.waitForTimeout(900);
    const r = await faintScan(page, want); n += r.n; if (r.worst < worst) { worst = r.worst; what = id + ' ' + r.worstWhat; }
  }
  console.log('FAINT checked ' + n + ' elements, worst ' + worst.toFixed(2) + ' at ' + what);
  expect(n, 'something faint was measured').toBeGreaterThan(0);
  expect(worst).toBeGreaterThanOrEqual(4.5);
});

test('light faint fine print on the After thanks step is at least 4.5:1', async ({ page }) => {
  await boot(page, { vp: { width: 390, height: 844 }, theme: 'light' });
  await page.getByLabel('Number who came').fill('12');
  await page.locator('[data-turnout-record]').click();
  await expect(page.locator('[data-after-neu][data-after-step="thanks"]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  // recording raises a notice with Undo, pinned over the fine print, and it stays while the pointer rests on it. The scan reads the pixels under each
  // line, so the notice is left out of the picture, as a11yFix2Ink does for its own pixel reads.
  await page.evaluate(() => { const sh = new CSSStyleSheet(); sh.replaceSync('.toast, .shell-line{ visibility:hidden !important; }'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; });
  const r = await faintScan(page, await faintTokens(page));
  console.log('FAINT thanks checked ' + r.n + ' elements, worst ' + r.worst.toFixed(2) + ' at ' + r.worstWhat);
  expect(r.n).toBeGreaterThan(0);
  expect(r.worst).toBeGreaterThanOrEqual(4.5);
});

// ─── THE DAY'S MENU BUTTON IS A TAP TARGET (reviewer 12/12: 37px tall) ───────────────────────────────────────────────────────────────────
for (const vp of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
  test('The Day’s Menu button is at least 44px tall and wide at ' + vp.width + 'x' + vp.height, async ({ page }) => {
    await bootDay(page, vp);
    const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
    await goToStage(page, 'The Day');
    await page.waitForTimeout(1200);
    const boxes = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^\s*Menu\s*$/.test(b.textContent) || b.getAttribute('aria-label') === 'Menu').filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; }));
    console.log('DAY MENU ' + vp.width + ' ' + JSON.stringify(boxes));
    for (const b of boxes) { expect(b.h, 'height').toBeGreaterThanOrEqual(44); expect(b.w, 'width').toBeGreaterThanOrEqual(44); }
  });
}

// ─── A PART PAGE IS aria-modal: FOCUS GOES IN ON OPEN AND BACK TO THE ROW ON CLOSE (reviewer 12/12: focus stayed behind the page) ──────────
test('a part page takes focus on open and gives it back to its row on close', async ({ page }) => {
  await boot(page, { vp: { width: 390, height: 844 }, plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await page.locator('[data-shell-tab="plan"]').click();
  const row = page.locator('[data-your-plan] [data-yp-section]').first();
  await expect(row).toBeVisible();
  await row.focus();
  const rowName = await row.evaluate((el) => el.textContent.trim().slice(0, 30));
  await page.keyboard.press('Enter');
  const dlg = page.locator('[role="dialog"][aria-modal="true"][data-parts-kit]');
  await expect(dlg).toHaveCount(1, { timeout: 10_000 });
  await page.waitForTimeout(800);
  const inside = await page.evaluate(() => { const d = document.querySelector('[role="dialog"][aria-modal="true"][data-parts-kit]'); return !!d && d.contains(document.activeElement); });
  console.log('PART PAGE focus inside on open: ' + inside + ' (row "' + rowName + '")');
  expect(inside, 'focus is inside the page').toBe(true);
  await page.locator('[data-part-back]').first().click();
  await expect(dlg).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(500);
  const back = await page.evaluate(() => { const a = document.activeElement; return a && a !== document.body && a.hasAttribute('data-yp-section') ? (a.textContent || '').trim().slice(0, 30) : (a ? a.tagName : 'none'); });
  console.log('PART PAGE focus after close: ' + back);
  expect(back, 'focus returns to the row that opened it').toBe(rowName);
});

// ─── EACH SCREEN HAS ITS OWN TITLE AND ONE h1 (reviewer 12/12: Your plan kept a stale "How much do you want to spend?" title; After and The Day wore the generic one) ───
test('each of the four places names itself in the tab title and has exactly one visible h1', async ({ page }) => {
  await boot(page, { vp: { width: 390, height: 844 }, plan: AHEAD() });
  await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('[data-shell-tabs]')).toBeVisible();
  const seen = {};
  for (const [id, label] of [['next', 'Next step'], ['plan', 'Your plan'], ['day', 'The Day'], ['after', 'After']]) {
    await page.locator('[data-shell-tab="' + id + '"]').click();
    await page.waitForTimeout(700);
    const m = await page.evaluate(() => ({ title: document.title, h1: [...document.querySelectorAll('h1')].filter((h) => h.getClientRects().length > 0 && getComputedStyle(h).visibility !== 'hidden').map((h) => h.textContent.trim().slice(0, 40)) }));
    seen[id] = m;
    console.log('TITLE ' + id + ': "' + m.title + '" h1: ' + JSON.stringify(m.h1));
    if (id !== 'next') expect.soft(m.title, id + ' title names the place').toContain(label);
    expect.soft(m.h1.length, id + ' has one h1').toBe(1);
  }
  expect(new Set(['plan', 'day', 'after'].map((k) => seen[k].title)).size, 'the three titles differ').toBe(3);
});
