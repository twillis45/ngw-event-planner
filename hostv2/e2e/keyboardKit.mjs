// The stand-in keyboard and the "can she see it" measure, shared by the keyboard specs (one copy).
import { COOKOUT } from './zzHeroHonestyKit.mjs';

// The full cookout the keyboard walks start from, and the same with no place yet.
const g = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
export const PLAN = (over = {}) => ({ ...COOKOUT(), id: 'kb', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map(g),
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...over });
export const NO_PLACE = { venue: '', venueAddress: '', venueKind: 'venue', venueConfirmed: false };

export const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 80)))));

/** Open a keyboard of the given visible height, the way `mode` says a browser does it. */
export async function keyboard(page, vp, mode, visible) {
  if (mode === 'resize') await page.setViewportSize({ width: vp.w, height: visible });
  else await page.evaluate((h) => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, get: () => h });
    window.visualViewport.dispatchEvent(new Event('resize'));
  }, visible);
  await frames(page);
}
export async function keyboardAway(page, vp, mode, { keepFocus = false } = {}) {
  if (!keepFocus) await page.evaluate(() => document.activeElement && document.activeElement.blur());
  if (mode === 'resize') await page.setViewportSize({ width: vp.w, height: vp.h });
  else await page.evaluate(() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); });
  await frames(page);
}

/** What covers the element, or where it leaves the visible strip. '' when she can see all of it. */
export const seen = (locator, visible) => locator.evaluate((el, h) => {
  const r = el.getBoundingClientRect();
  if (r.top < -0.5 || r.bottom > h + 0.5) return `outside the visible ${h}: ${Math.round(r.top)}..${Math.round(r.bottom)}`;
  const inset = 3;   // inside the border and the rounded corner
  const points = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width / 2, r.top + inset], [r.left + r.width / 2, r.bottom - inset], [r.left + r.height / 2, r.top + r.height / 2], [r.right - r.height / 2, r.top + r.height / 2]];
  for (const [x, y] of points) {
    const top = document.elementFromPoint(x, y);
    const own = top && (top === el || el.contains(top) || (top.closest('label') && top.closest('label').contains(el)) || top.parentElement === el.parentElement);
    if (!own) return `covered at ${Math.round(x)},${Math.round(y)} by ${top ? top.tagName + '.' + String(top.className).slice(0, 40) : 'nothing'}`;
  }
  return '';
}, visible);
