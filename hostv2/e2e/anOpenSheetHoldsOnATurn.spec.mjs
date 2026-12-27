// ─── AN OPEN SHEET HOLDS ON A TURN (coordinator-approved fix, 12/4/2026) ────
//
// A sheet rises once, when it opens. Turning the device with it open used to
// run that entrance again: a sheet rises with `sheetrise`, but at 640-1023
// (tall enough) it is a centered panel that rose with its own `panelrise`, and
// from 1024 a card docked beside a part page had `animation:none`. A turn
// across those bands changed the animation's name, and a new name is a new
// animation: the open sheet dropped to 40% and slid back up (from 320px below,
// on #473's CI failure; fixtures.mjs, turnTo). Part pages already held
// (data-risen, PartsKitV2).
//
// Measured on every surface a host can have open: a sheet (You & settings), a
// part page (Venue), the Guests kit (Your invite), and a card docked beside a
// part page (People you're hiring; a plain sheet below 1024). For each: open
// it, let it rest, turn the screen and turn it back, filming the surface's
// opacity and transform on every frame for 900ms. Every frame drawn at the new
// size must already be the state the turned layout rests in: one that differs
// is motion replayed. (Frames still at the old size are the old layout, not
// motion, and are not compared.)
import { test, expect, settled, sheetSettled, layoutSettled, dateIn, openSectionByName, openPartMore } from './fixtures.mjs';

const EV = {
  id: 'hold-turn', name: 'Rosa’s 40th', type: 'Birthday Party', createdAt: '2026-11-20', date: dateIn(20),
  guestCount: 14, guestCountSource: 'host', guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(10), budget: [], timeline: [], totalBudget: 2400, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD',
  vendors: [{ id: 'v1', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true, email: 'events@example.com' }],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
};

const SURFACES = [
  { kind: 'a sheet (You & settings)', sel: '.sheet', open: async (page) => { await page.goto('?elegant=1&open=settings'); await settled(page); await sheetSettled(page); } },
  { kind: 'a part page (Venue)', sel: '[data-parts-kit]:not([data-under])', open: async (page) => { await page.goto('?elegant=1'); await settled(page); await openSectionByName(page, 'Venue', { settle: 900 }); } },
  { kind: 'the Guests kit (Your invite)', sel: '[data-guests-kit]', open: async (page) => { await page.goto('?elegant=1&open=invite'); await settled(page); await sheetSettled(page); } },
  { kind: 'a card beside a part page (People you’re hiring)', sel: '.sheet', open: async (page) => {
    await page.goto('?elegant=1'); await settled(page);
    await openSectionByName(page, 'People you', { settle: 600 });
    await openPartMore(page, 'vendors', 'Everyone, card by card');
    await page.locator('.sheet[role="dialog"]').first().waitFor({ state: 'visible' });
  } },
];

const film = ([sel, ms]) => new Promise((done) => {
  const out = []; const t0 = performance.now();
  const tick = () => {
    const el = [...document.querySelectorAll(sel)].pop();
    if (el) { const cs = getComputedStyle(el); out.push({ t: Math.round(performance.now() - t0), w: innerWidth, h: innerHeight, op: +(+cs.opacity).toFixed(2), tf: cs.transform }); }
    if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done(out);
  };
  requestAnimationFrame(tick);
});

for (const s of SURFACES) {
  test(`${s.kind}: turning the screen does not run its entrance again`, async ({ page }) => {
    const vp = page.viewportSize();
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await s.open(page);
    await layoutSettled(page);
    await expect(page.locator(s.sel).last(), `${s.kind}: premise, it is open`).toBeVisible();
    // A finished rise whose duration GROWS on a turn runs its tail again (a shorter one stays finished: a docked card's 0s). The frames below
    // catch that only when one happens to be drawn in those milliseconds; this catches it every time.
    const rise = () => page.locator(s.sel).last().evaluate((el) => { const cs = getComputedStyle(el); return cs.animationName === 'sheetrise' ? parseFloat(cs.animationDuration) : null; });
    const opened = await rise();
    for (const [size, where] of [[{ width: vp.height, height: vp.width }, 'turned'], [vp, 'turned back']]) {
      const filmed = page.evaluate(film, [s.sel, 900]);
      await page.setViewportSize(size);
      const frames = (await filmed).filter((f) => f.w === size.width && f.h === size.height);
      await layoutSettled(page);
      const now = await rise();
      if (opened !== null && now !== null) expect(now, `${s.kind}, ${where}: the entrance it ran does not get longer (seconds)`).toBeLessThanOrEqual(opened);
      const rest = await page.locator(s.sel).last().evaluate((el) => { const cs = getComputedStyle(el); return { op: +(+cs.opacity).toFixed(2), tf: cs.transform }; });
      expect(frames.length, `${where}: premise, frames were filmed at the new size`).toBeGreaterThan(10);
      const moving = frames.filter((f) => f.op !== rest.op || f.tf !== rest.tf).map((f) => `${f.t}ms op ${f.op} ${f.tf}`);
      expect(moving, `${s.kind}, ${where} (${size.width}x${size.height}): frames off its resting state ${rest.op} ${rest.tf}`).toEqual([]);
    }
  });
}
