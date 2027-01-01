// ─── AFTER, MONEY AND YOUR PLAN ON A DESKTOP: ONE HEAD, PLATES THAT FILL THE FOLD, ONE LIT SIGNAL (?neu=1; canvas BX-after-D, MN-D, YP1-D, owner 12/12/2026) ───
// Owner: "desktop screens are a reskin of the phone; judge against the canvas desktop renders." An independent reviewer measured at 1440x900:
//   AFTER   four stacked headers (menu, date, event name, "How it'll land."), a column with dead space right and below.
//   MONEY   six stacked headers, content running off the fold, a lit key floating above the content, an inset of 6px on the left plate.
//   PLAN    ~23 keys, running off the fold, two lit signals (the open key's amber lip AND the plate's lit Open key), the open key marked by bold only.
//   THANKS  the thank-you run at 390 clipped "Open in Messages" to "Open in Message", its glyph against the left edge.
// Every claim below is MEASURED in a real browser (never looked at); each screen is saved to review-shots/desk-am/ and read.
// Made-up plans only (@example.com, 555 numbers).
import fs from 'node:fs';
import { test, expect, settled, dateIn, quietDateIn, openSectionByName } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import { SIDEBAR_DOORS } from '../src/planDoorIds.js';
import { OVER_PLAN } from './overBudgetPlan.mjs';

const TOK = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));
const SHOTS = new URL('../review-shots/desk-am/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
const D = { name: '1440x900', width: 1440, height: 900, padY: TOK.space.stageY };
const IL = { name: '1180x820', width: 1180, height: 820, padY: TOK.space.stageXIL };
const WIDE = [D, IL];

const PAST = {
  id: 'e2e-am-after', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01',
  date: dateIn(-2), startTime: '18:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  guestMode: 'list', guestEstimate: 6, guestCountSource: 'host',
  guests: [
    { id: 'g1', name: 'Jordan Hale', rsvp: 'Yes', email: 'jordan@example.com', phone: '202-555-0101' },
    { id: 'g2', name: 'Dee Park', rsvp: 'Yes', email: 'dee@example.com', phone: '202-555-0102' },
    { id: 'g7', name: 'Ana Ruiz', rsvp: 'Yes', email: 'ana@example.com', phone: '202-555-0107' },
    { id: 'g3', name: 'Sam Ortiz', rsvp: 'No', email: 'sam@example.com' },
  ],
  vendors: [], budget: [], timeline: [],
};
const MONEY = { id: 'e2e-am-money', name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800,
  budget: [], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], guests: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, allergiesNoted: true, hostName: 'Pat Example' };
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const PLAN = { id: 'e2e-am-plan', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }], timeline: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'music', category: 'Music', budgeted: 300, actual: 0 }, { id: 'decor', category: 'Decor', budgeted: 200, actual: 50 }, { id: 'rent', category: 'Rentals', budgeted: 250, actual: 0 }] };

const boot = async (page, vp, ev) => {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&neu=1'); await settled(page);
};
const leaveCalm = async (page) => {
  const go = page.locator('[data-neu-calm-go]');
  if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(500);
};
const shot = async (page, name) => { await page.waitForTimeout(450); return page.screenshot({ path: SHOTS + name + '.png' }); };
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });
const rectOf = (page, sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; });

// A plate's inside, MEASURED: every direct child that is itself a surface (raised or carved) sits at least `inside` px from the plate's edge.
// (neuAudit R3 lets a plate of keys sit at 6; the owner's ask is 10 on the plates, so this is stricter than the audit and says so.)
const insets = (page, sel, inside) => page.locator(sel).first().evaluate((plate, min) => {
  const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
  const surface = (el) => /\d+px\s+\d+px\s+\d+px/.test(getComputedStyle(el).boxShadow) && getComputedStyle(el).boxShadow !== 'none';
  const r = plate.getBoundingClientRect(); const bad = []; const scrolls = plate.scrollHeight > plate.clientHeight + 1;   // a plate that scrolls has content past its foot: only the top and sides can be measured
  const walk = (el, depth) => {
    for (const k of el.children) {
      if (!vis(k)) continue;
      if (surface(k)) {
        const c = k.getBoundingClientRect();
        if (scrolls && c.top >= r.bottom) continue;
        const m = Math.min(c.left - r.left, r.right - c.right, c.top - r.top, scrolls ? Infinity : r.bottom - c.bottom);
        if (m < min) bad.push((k.getAttribute('aria-label') || k.className.toString().slice(0, 30) || k.tagName) + ' ' + Math.round(m) + 'px');
      } else if (depth < 2) walk(k, depth + 1);
    }
  };
  walk(plate, 0);
  return bad;
}, inside);

// ── AFTER ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
for (const vp of WIDE) test('After at ' + vp.name + ': one head, the plates fill the pane, every step has its light', async ({ page }) => {
  await boot(page, vp, PAST);
  const here = page.locator('[data-after-neu]');
  await expect(here).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  await test.step('one head: no menu, no date line over a name over a title; the plan’s name and date are ONE line in the left plate', async () => {
    expect(await page.locator('[data-after-neu] [data-tt-head]:visible, [data-after-neu] .ev-eyebrow:visible, [data-after-neu] .tt-menu:visible').count(), 'stacked head pieces on the page').toBe(0);
    const heads = await page.locator('[data-after-neu] h1:visible, [data-after-neu] h2:visible').evaluateAll((els) => els.filter((e) => !e.closest('.neu-bxp')).map((e) => e.textContent.trim()));
    expect(heads, 'headings outside a plate').toEqual([]);
    const id = page.locator('[data-after-steps] [data-am-id]');
    await expect(id).toBeVisible();
    await expect(id).toContainText('Rosa’s Harvest Dinner');
    const lines = await id.evaluate((el) => { const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.4; return Math.round(el.getBoundingClientRect().height / lh); });
    expect(lines, 'the id line is one line').toBe(1);
    const h1 = await rect(page.locator('[data-after-steps] h1:not([data-screen-name])'));
    const idr = await rect(id);
    expect(h1.y, 'the title is under the id line').toBeGreaterThanOrEqual(idr.bottom - 1);
  });
  await test.step('the plates fill the pane: top at the stage’s padding, foot at the sidebar’s foot (no dead space below), 10px inside', async () => {
    const side = await rectOf(page, '.srail');
    for (const sel of ['[data-after-steps]', '[data-after-detail]']) {
      const r = await rectOf(page, sel);
      expect(Math.abs(r.bottom - side.bottom), sel + ' foot vs the sidebar’s foot').toBeLessThanOrEqual(2);
      expect(Math.round(r.y), sel + ' top is the stage’s padding').toBe(vp.padY);
      expect(await insets(page, sel, 10), sel + ' inside').toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight), 'the page does not scroll').toBe(true);
  });
  await test.step('the left plate is the step list: a state light on every row, the open one pressed in', async () => {
    const rows = page.locator('[data-after-steps] [data-step-row]');
    await expect(rows).toHaveCount(4);
    for (let i = 0; i < 4; i++) await expect(rows.nth(i).locator('.neu-light')).toHaveCount(1);
    await expect(page.locator('[data-after-steps] [data-step-row][aria-current="true"]')).toHaveCount(1);
    expect((await neuAudit(page, '[data-after-steps]')).filter((v) => !v.startsWith('R2')), 'standards on the steps plate').toEqual([]);
    expect((await neuAudit(page, '[data-after-detail]')).filter((v) => !v.startsWith('R2')), 'standards on the step plate').toEqual([]);
    expect(await page.locator('[data-after-neu] .neu-af-cta:visible').count(), 'one lit key').toBe(1);
  });
  await shot(page, 'after-' + vp.name);
});

// ── THE THANK-YOU RUN AT 390 ──────────────────────────────────────────────────────────────────────────────────────────────────
test('the thank-you run at 390x844 shows "Open in Messages" whole, its glyph clear of the edge', async ({ page }) => {
  await boot(page, { width: 390, height: 844 }, PAST);
  await expect(page.locator('[data-after-neu]')).toBeVisible({ timeout: 15_000 });
  await page.locator('[data-turnout-record]').click();
  await page.locator('[data-thanks-open]').click();
  await expect(page.locator('[data-thanks-run]')).toBeVisible({ timeout: 10_000 });
  await page.locator('.neu-af-trio').waitFor();
  const keys = await page.locator('.neu-af-trio > .neu-af-key').evaluateAll((els) => els.map((el) => {
    const kr = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    const glyph = el.querySelector('svg'); const gr = glyph ? glyph.getBoundingClientRect() : null;
    const rng = document.createRange(); rng.selectNodeContents(el);
    const textRight = Math.max(...[...el.querySelectorAll('*')].filter((n) => n.children.length === 0 && n.textContent.trim()).map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().right; }), 0);
    return { who: el.textContent.trim(), clipped: el.scrollWidth > el.clientWidth + 1, left: gr ? gr.left - kr.left : null, textRight: textRight ? kr.right - textRight : null, h: kr.height, oy: cs.overflow };
  }));
  const text = keys.find((k) => /Messages/.test(k.who));
  expect(text, 'the Open in Messages key is there: ' + JSON.stringify(keys.map((k) => k.who))).toBeTruthy();
  expect(text.who).toBe('Open in Messages');
  for (const k of keys) {
    expect(k.clipped, k.who + ' is clipped').toBe(false);
    if (k.left != null) expect(k.left, k.who + ' glyph inset from the key’s left edge').toBeGreaterThanOrEqual(TOK.space.gapRow);
    if (k.textRight != null) expect(k.textRight, k.who + ' label clear of the key’s right edge').toBeGreaterThanOrEqual(TOK.space.gapRow);
  }
  await shot(page, 'thanks-390');
});

// ── MONEY ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
for (const vp of WIDE) for (const [what, ev] of [['on budget', MONEY], ['over budget', OVER_PLAN]]) {
  test('Your money (' + what + ') at ' + vp.name + ': one head, the lit key in its plate, plates held to the fold, 10px inside', async ({ page }) => {
    await boot(page, vp, ev); await leaveCalm(page);
    await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
    const cols = page.locator('[data-vp="money"]'); await expect(cols).toBeVisible();
    await test.step('no head over the plates (12/18/2026, panelTopsAlign): the sidebar is the way back, so Back and the title are not drawn; the plates start on the stage’s top; the menu stays', async () => {
      const a = await rectOf(page, '[data-vp="money"] > .neu-vp-a');
      expect(a.y, 'the plates start on the stage’s top padding, level with the sidebar').toBe(vp.padY);
      expect(await page.locator('.gk-part .view > .navbar').isVisible(), 'Back is not drawn on this stage').toBe(false);
      const heads = await page.locator('.gk-part .view :is(h1,h2,h3):visible').evaluateAll((els) => els.filter((e) => !e.closest('[data-vp]') && !e.closest('.ltrow')).map((e) => e.textContent.trim()));
      expect(heads, 'no heading over the plates').toEqual([]);
      await expect(page.locator('.gk-part .view .ltrow .lt'), 'the title stays in the page for a screen reader').toHaveText('Your money');
      await expect(page.locator('.gk-part .view .ltrow .ic'), 'the ⋯ menu stays').toBeVisible();
    });
    await test.step('the one lit key is inside the left plate', async () => {
      const lit = page.locator('.gk-part .neu-af-cta:visible'); expect(await lit.count(), 'one lit key').toBe(1);
      const kr = await rect(lit.first()); const a = await rectOf(page, '[data-vp="money"] > .neu-vp-a');
      expect(kr.x >= a.x && kr.right <= a.right && kr.y >= a.y && kr.bottom <= a.bottom, 'the lit key sits in the left plate').toBe(true);
      expect(await page.locator('.gk-part .action:visible').count(), 'no floating action bar').toBe(0);
    });
    await test.step('the plates stop at the fold; what does not fit scrolls INSIDE a plate, the page never does', async () => {
      for (const sel of ['[data-vp="money"] > .neu-vp-a', '[data-vp="money"] > .neu-vp-b']) {
        const r = await rectOf(page, sel);
        expect(r.bottom, sel + ' ends at the stage’s foot').toBeLessThanOrEqual(vp.height - vp.padY + 1);
        expect(await insets(page, sel, 10), sel + ' inside').toEqual([]);
      }
      for (const sel of ['.neu-wellrows', '.neu-costcard']) if (await page.locator(sel).count()) expect(await page.locator(sel).first().evaluate((el) => Math.min(...['Top', 'Right', 'Bottom', 'Left'].map((d) => parseFloat(getComputedStyle(el)['padding' + d])))), sel + ' keeps its rows 10px inside its card').toBeGreaterThanOrEqual(10);
      expect(await page.locator('.gk-part .view').first().evaluate((el) => el.scrollHeight <= el.clientHeight + 1), 'the page itself does not scroll').toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (vp === D && ev === MONEY) await expect(page.locator('[data-vp="money"] > .neu-vp-a [data-national]'), 'premise: the left plate is measured with its national-price line (4.14)').toBeVisible();
      if (vp === D && ev === MONEY) for (const sel of ['[data-vp="money"] > .neu-vp-a', '[data-vp="money"] > .neu-vp-b']) {
        expect(await page.locator(sel).evaluate((el) => el.scrollHeight <= el.clientHeight + 1), sel + ' holds all its content at 1440x900 (the board does)').toBe(true);
      }
    });
    await test.step('the neumorphism standards hold on both plates', async () => {
      for (const sel of ['[data-vp] > .neu-vp-a', '[data-vp] > .neu-vp-b']) {
        const scrolls = await page.locator(sel).evaluate((el) => el.scrollHeight > el.clientHeight + 1);   // content clipped by a scrolling plate has no inside to measure and is not under a thumb (the audit is not scroll-aware)
        expect.soft((await neuAudit(page, sel)).filter((v) => !v.startsWith('R2') && !(scrolls && /^R[37]/.test(v))), sel).toEqual([]);
      }
    });
    await shot(page, 'money-' + (ev === MONEY ? 'ok' : 'over') + '-' + vp.name);
  });
}

// ── YOUR PLAN ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const toPlan = async (page) => {
  await expect(page.locator('[data-neu-calm-go]')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(async () => { if (await page.locator('[data-neu-calm]').count()) await page.locator('[data-neu-calm-go]').click({ timeout: 2000 }); await expect(page.locator('[data-neu-calm]')).toHaveCount(0, { timeout: 2000 }); }).toPass({ timeout: 20_000 });
  await page.locator('[data-shell-place="plan"]').click();
  await expect(page.locator('.board[data-shell-view="plan"] .yp-row').first()).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(600);
};
for (const vp of WIDE) test('Your plan at ' + vp.name + ': fewer keys, the rest behind More, one lit signal, the open key carved', async ({ page }) => {
  await boot(page, vp, PLAN); await toPlan(page);
  const board = page.locator('.board[data-shell-view="plan"]');
  await test.step('every door, no More', async () => {
    // On a desktop (deskSel true) planDoors.js line 41 draws all doors and no More tile (owner 12/15/2026, superseding 12/12/2026).
    await expect(board.locator('[data-yp-more]')).toHaveCount(0);
    for (const k of ['ask', 'family', 'cohosts', 'pass']) expect(await board.locator('[data-yp-section="' + k + '"]:visible').count(), k + ' is drawn').toBe(1);
    // Owner 12/26/2026, "Build the compact grid", and 12/28/2026, "remove the repeats": Settings and "Feeling stuck?" are in the sidebar,
    // so beside it there is no key for either.
    for (const k of SIDEBAR_DOORS) await expect(board.locator('[data-yp-section="' + k + '"]')).toHaveCount(0);
    await expect(page.locator('.srail [data-settings-key]')).toBeVisible();
    await expect(page.locator('.srail .srail-row[aria-label="Feeling stuck?"]')).toBeVisible();
  });
  await test.step('the page fits the fold with the whole key set, and nothing is cut mid-line', async () => {
    const over = await board.evaluate((el) => { let n = el; while (n && n !== document.documentElement) { const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) return { scrollable: n.className.toString().slice(0, 30), by: n.scrollHeight - n.clientHeight }; n = n.parentElement; } return null; });
    // 1440x900: nothing runs off the fold. 1180x820: the board's own render (YP1-IL) runs past the fold with More open, so there the claim is that every key is in view and nothing is cut under them.
    if (vp === D) expect(over, 'something scrolls under the keys').toBeNull();
    const lowest = await board.locator('.yp-row:visible').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().bottom)));
    expect(lowest, 'every visible key is above the fold').toBeLessThanOrEqual(vp.height);
    expect(await board.locator('.ef-watch:visible').count(), 'no list cut mid-line under the keys').toBe(0);
  });
  await test.step('ONE lit signal: the plate’s Open key; no key wears a light, and the open key is carved', async () => {
    expect(await page.locator('.neu-af-cta:visible').count()).toBe(1);
    const probe = await page.evaluate(() => {
      const p = document.createElement('div'); document.querySelector('[data-neu]').appendChild(p);
      p.style.boxShadow = 'var(--neu-lip-needs)'; const lip = getComputedStyle(p).boxShadow;
      p.style.boxShadow = 'var(--neu-carve), var(--neu-c-rim-carve)'; const carve = getComputedStyle(p).boxShadow;
      p.style.background = 'var(--neu-c-well)'; const well = getComputedStyle(p).backgroundColor; p.remove();
      const first = lip.split(/,(?![^(]*\))/)[0].trim();
      return { lipColor: (first.match(/rgba?\([^)]*\)/) || [''])[0], carve, well };
    });
    const state = await board.locator('.yp-row').evaluateAll((els, lipColor) => els.filter((e) => e.getClientRects().length).map((e) => ({ k: e.getAttribute('data-yp-section') || e.getAttribute('data-yp-part'), open: e.hasAttribute('data-yp-open'), lit: !!lipColor && getComputedStyle(e).boxShadow.includes(lipColor), shadow: getComputedStyle(e).boxShadow, bg: getComputedStyle(e).backgroundColor })), probe.lipColor);
    expect(state.filter((s) => s.lit).map((s) => s.k), 'keys wearing the amber lip').toEqual([]);
    const open = state.filter((s) => s.open); expect(open.length).toBe(1);
    expect(open[0].shadow, 'the open key is carved (the well’s inner shadow)').toBe(probe.carve);
    expect(open[0].bg, 'the open key sits on the well’s colour').toBe(probe.well);
  });
  await shot(page, 'plan-' + vp.name);
});
