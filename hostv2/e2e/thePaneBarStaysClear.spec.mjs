// ─── THE PANE BAR STAYS CLEAR (owner, 12/1/2026, iPad Safari landscape) ──────
// On Guests & invite (?parts=new) the eyebrow "Who's coming" drew over
// "‹ Your plan" and the bar's "Add names" covered "12 guests". The bar (back
// link left, the pane's one action right) floats over the page with no ground,
// so the page scrolled under it. Every part page shares that bar (the kit's
// .tablet .view > .navbar and .action), so it is fixed once there: the band is
// the scroll area's top border, which scrolled content cannot paint over. And
// no eyebrow above the headline (owner, 11/25: "no eyebrows" in the host shell).
// 390, 1024 and 1194 (iPad landscape with the sidebar), at heights where the
// page scrolls as in Safari with its bars, today's shell and the new one, at
// rest and scrolled. Made-up plan only.
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 12, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], timeline: [], vendors: [], guests: [],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  id: 'pb-clear', name: 'Dana’s send-off', type: 'Retirement Party',
};

// What is painted at each sampled point of the bar band: the bar's own controls
// or nothing of the page's content.
const barHits = (page) => page.evaluate(() => {
  const vis = (sel) => [...document.querySelectorAll(sel)].find((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0);
  const view = vis('.gk .view');
  const back = vis('.gk .view > .navbar');
  const act = vis('.gk .action');
  const out = { leaks: [], back: null, act: null };
  const own = (el) => !!el && ((back && back.contains(el)) || (act && act.contains(el)));
  // On a phone the bar is part of the page and scrolls away with it: nothing to overlap.
  if (back && back.getBoundingClientRect().bottom <= 0) { out.back = true; out.away = true; }
  else if (back) {
    const r = back.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    out.back = own(hit);
    // Across the band, from the view's left to its right, at the bar's middle.
    const v = view.getBoundingClientRect();
    for (let x = v.left + 4; x < v.right - 4; x += 12) {
      const h = document.elementFromPoint(x, r.top + r.height / 2);
      if (h && h !== view && view.contains(h) && !own(h) && (h.innerText || '').trim()) out.leaks.push((h.className || h.tagName) + ': ' + h.innerText.trim().slice(0, 24));
    }
  }
  if (act && act.getBoundingClientRect().top < 120) {
    const r = act.getBoundingClientRect();
    out.act = own(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }
  out.leaks = [...new Set(out.leaks)];
  return out;
});
const scrollView = (page, y) => page.evaluate((y) => { const v = [...document.querySelectorAll('.gk .view')].find((e) => e.offsetParent !== null); if (v) v.scrollTop = y; }, y);

for (const [w, h, shell] of [[390, 560, ''], [1024, 600, ''], [1194, 640, ''], [390, 560, '&shell=new'], [1024, 600, '&shell=new'], [1194, 640, '&shell=new']]) {
  for (const door of [PART_NAME.guests]) {
    test(`${w}${shell ? ' new shell' : ''}: ${door}: the bar stays clear at rest and scrolled`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript((e) => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      }, EV);
      await page.goto('?elegant=1&parts=new' + shell);
      await settled(page);
      await openSectionByName(page, door, { settle: 1200 });
      for (const y of [0, 60, 110, 180]) {
        await scrollView(page, y);
        await page.waitForTimeout(150);
        const m = await barHits(page);
        expect(m.back, `scrolled ${y}: the back link is on top`).toBe(true);
        if (m.act !== null) expect(m.act, `scrolled ${y}: the bar's button is on top`).toBe(true);
        expect(m.leaks, `scrolled ${y}: nothing of the page paints in the bar`).toEqual([]);
      }
      // The page really scrolled under the bar (or the check proves nothing).
      expect(await page.evaluate(() => { const v = [...document.querySelectorAll('.gk .view')].find((e) => e.offsetParent !== null); return v ? v.scrollTop : 0; })).toBeGreaterThanOrEqual(60);
      if (door === PART_NAME.guests) {
        await expect(page.locator('[data-section-headline] .gk-head-fig')).toHaveText('12 guests');
        // No eyebrow above the headline.
        await expect(page.locator('[data-section-headline] .gk-head-label')).toHaveCount(0);
      }
    });
  }
}
