// ─── A BAR STAYS ON SCREEN WHEN THE DEVICE TURNS (coordinator, 12/4/2026) ────
// theRunningTotalCoversNoAction caught it 2 times in 10, on main too: turned
// from 768x1024 to 1024x768, the food sheet's running total ended at 776 in a
// 768 viewport. Measured frame by frame (12/4/2026), it was no stale height:
// the turn crossed 1023/1024, where the centered tablet panel used its own
// keyframe (`panelrise`) and the column sheet `sheetrise`. A changed
// animation-name restarts the animation, so every open sheet replayed its
// entrance, rising again from up to 320px below, its docked bar with it, for
// about half a second after every turn across that line.
//
// The sweep: open each kind of surface, turn the device, and two frames later,
// with no settle time, every bar docked to the bottom sits wholly on screen:
// a sheet's foot or running total, any fixed bar anchored to the bottom, and
// the sheet or part page that carries them.
// Then once more after it settles. Both directions. Demo data; nothing sent.
import { test, expect, openSectionByName, openEventsSheet, dateIn, toFoodSheet, settled } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EVENT = {
  id: 'turn-ev', name: 'Demo 40th Birthday', type: 'Birthday', createdAt: '2026-11-01',
  date: dateIn(9), startTime: '18:00', startTimeSource: 'host',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g2', name: 'Riley Park', rsvp: 'Yes' }],
  vendors: [], budget: [{ id: 'food', category: 'Food', budgeted: 2500, actual: 0 }], timeline: [],
};

const boot = async (page) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT);
  await page.goto('?elegant=1');
  await settled(page);
};

// Runs in the page, two frames after the turn: every bottom-docked bar.
const bars = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const vh = innerHeight;
  const seen = (e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getClientRects().length; };
  const name = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  const out = [];
  // A sheet's docked foot and running total, and the surface itself: a sheet
  // or a part page rising again carries everything docked to it.
  for (const e of document.querySelectorAll('.sheet > .ftotal, .sheet > .sheet-foot, .sheet, [data-parts-kit]:not([data-under])')) if (seen(e)) out.push(e);
  // Any fixed bar anchored to the bottom (not a full-screen layer: a scrim is
  // not a bar).
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (cs.position !== 'fixed' || cs.bottom === 'auto' || parseFloat(cs.bottom) > 48 || !seen(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.height === 0 || r.height > vh * 0.5) continue;
    out.push(e);
  }
  done({ vh, bars: [...new Set(out)].map((e) => { const r = e.getBoundingClientRect(); return { name: name(e).slice(0, 60), top: Math.round(r.top), bottom: Math.round(r.bottom * 10) / 10 }; }) });
})));

const onScreen = (m, where) => {
  const off = m.bars.filter((b) => b.bottom > m.vh + 0.5 || b.top < 0).map((b) => `${b.name} ${b.top}-${b.bottom} in ${m.vh}`);
  expect(off, `${where}: bars off screen`).toEqual([]);
};

const turn = async (page, where, must = '.ftotal') => {
  const vp = page.viewportSize();
  await page.setViewportSize({ width: vp.height, height: vp.width });
  const now = await page.evaluate(bars);
  expect(await page.locator(must).count(), `${where}: premise, ${must} is open`).toBeGreaterThan(0);
  expect(now.bars.length, `${where}: premise, a docked bar was measured`).toBeGreaterThan(0);
  onScreen(now, `${where}, as it turns`);
  await page.waitForTimeout(700);
  onScreen(await page.evaluate(bars), `${where}, once settled`);
};

test('the food sheet\'s running total stays on screen through a turn and back', async ({ page }) => {
  await boot(page);
  await openSectionByName(page, PART_NAME.food, { settle: 900 });
  await toFoodSheet(page);
  await page.waitForTimeout(900);
  await turn(page, 'food sheet, turned');
  await turn(page, 'food sheet, turned back');
});

test('every sheet holds still through a turn and back', async ({ page }) => {
  await boot(page);
  await openEventsSheet(page);
  await page.waitForTimeout(900);
  await turn(page, 'the events sheet, turned', '.sheet');
  await turn(page, 'the events sheet, turned back', '.sheet');
});

test('a part page holds still through a turn and back', async ({ page }) => {
  await boot(page);
  await openSectionByName(page, PART_NAME.food, { settle: 900 });
  await page.waitForTimeout(900);
  await turn(page, 'the food part page, turned', '[data-parts-kit]');
  await turn(page, 'the food part page, turned back', '[data-parts-kit]');
});
