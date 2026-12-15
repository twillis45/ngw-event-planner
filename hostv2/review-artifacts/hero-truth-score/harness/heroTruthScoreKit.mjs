// Independent scorer's kit (hero truth score, 12/15/2026). Expected values come from the seed, never from the screen.
import fs from 'node:fs';
export const OUT = process.env.HTS_OUT || '/tmp/hts-out';
fs.mkdirSync(OUT, { recursive: true });
export const PLANS = JSON.parse(fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8'));
const pad = (n) => String(n).padStart(2, '0');
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
export const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
export const COOKOUT = { id: 'ht-cookout', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [] };
// a plan with every question answered, 35 days out: nothing late, nothing due today
export const QUIET = { ...COOKOUT, id: 'hts-quiet', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => g(n, 'Maybe')),
  dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
export const QUIET_TODAY = '2026-12-14';
// a timeline row due on (event date + leadDays)
export const row = (id, leadDays, o = {}) => ({ id, week: '2 weeks out', leadDays, task: 'Task ' + id, done: false, owner: '', category: 'planning', ...o });
export const dueOn = (ev, iso) => Math.round((new Date(iso + 'T12:00:00Z') - new Date(ev.date + 'T12:00:00Z')) / 86400000);
// what the seed says about lateness: open timeline steps whose date is before today (a snoozed step is not late)
export const seedLate = (ev, today) => (ev.timeline || []).filter((t) => !t.done && Number.isFinite(t.leadDays) && addDays(ev.date, t.leadDays) < today && !(t.snoozedUntil && t.snoozedUntil > today)).length;
export const seedDueToday = (ev, today) => (ev.timeline || []).filter((t) => !t.done && Number.isFinite(t.leadDays) && addDays(ev.date, t.leadDays) === today).length;
const OFF = { UTC: 0, 'America/Los_Angeles': -8, 'Asia/Tokyo': 9, 'America/New_York': -5 };
export const instant = (iso, hh, mm, tz) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, hh - OFF[tz], mm)); };
export const emit = (o) => fs.appendFileSync(OUT + '/' + (process.env.HTS_FILE || 'cells.jsonl'), JSON.stringify(o) + '\n');
export const VP = {
  D: { w: 1440, h: 900, touch: false }, IL: { w: 1180, h: 820, touch: true }, IP: { w: 820, h: 1180, touch: true }, P: { w: 390, h: 844, touch: true, mobile: true },
  PL: { w: 844, h: 390, touch: true, mobile: true }, PL2: { w: 740, h: 360, touch: true, mobile: true }, PL3: { w: 667, h: 375, touch: true, mobile: true },
  W1024: { w: 1024, h: 768, touch: false }, W1023: { w: 1023, h: 768, touch: false },
};
export async function boot(browser, { vp, ev, today, hh = 10, mm = 0, tz = 'UTC', skipCalm = true, neu = true, theme = 'dark', locale = 'en-US' }) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: !!vp.mobile, timezoneId: tz, locale });
  await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String((e && e.message) || e)));
  await page.clock.setFixedTime(instant(today, hh, mm, tz));
  await page.addInitScript(([e, skip, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (skip) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, skipCalm, theme]);
  await page.goto((neu ? '?elegant=1&neu=1' : '?elegant=1') + '&theme=' + theme + '&noanalytics=1');
  await page.waitForTimeout(2200);
  return { ctx, page, errors };
}
// everything the Next-step screen says about lateness, visible text only
export const readNext = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[inert]'); };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
  const board = document.querySelector('.board[data-shell-view="next"]');
  const tile = document.querySelector('[data-dn-tile="session"]');
  const rail = document.querySelector('[data-vp-rail]');
  const rt = rail ? rail.querySelector('.neu-rail-b.is-today') : null;
  const badge = rt ? rt.querySelector('.neu-rail-late') : null;
  const thenLate = board ? [...board.querySelectorAll('.then-fold *')].filter((e) => vis(e) && e.children.length === 0 && /\b\d+ days? late\b|\blate\b/i.test(e.textContent)).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).slice(0, 6) : [];
  const pulse = [...document.querySelectorAll('.pulse-rw')].filter(vis).map(T);
  const ask = board ? board.querySelector('.escreen.on .ask') : null;
  return { board: !!board && vis(board), ask: T(ask), tile: tile && vis(tile) ? T(tile) : null, tileWords: tile && vis(tile) ? T(tile.querySelector('small')) : null, tileN: tile && vis(tile) ? T(tile.querySelector('[data-dn-tile-n]')) : null,
    rail: rail && vis(rail) ? T(rail) : null, railToday: rt && vis(rt) ? T(rt) : null, railBadge: badge && vis(badge) ? T(badge) : null, thenLate, pulse, text: T(board) || '' };
});
export const lateNum = (s) => { const m = /\b(\d+) late\b/.exec(s || ''); return m ? Number(m[1]) : null; };
export const readCalm = async (page) => {
  const d = await page.evaluate(() => {
    const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const c = document.querySelector('[data-neu-calm]'); if (!c) return null;
    const side = c.querySelector('[data-neu-calm-side]'); const wait = c.querySelector('.neu-calm-wait');
    return { cls: c.className, aria: c.getAttribute('aria-label'), asideShown: vis(side), waitShown: vis(wait), waitText: wait ? T(wait) : null,
      waitDisplay: wait ? getComputedStyle(wait).display : null, asideRows: side && vis(side) ? [...side.querySelectorAll('.neu-calm-row, .neu-calm-lead')].filter(vis).map((e) => ({ lead: e.classList.contains('neu-calm-lead'), cls: e.className, text: T(e) })) : [] };
  });
  if (!d) return null;
  // what a screen reader gets: the accessibility tree of the dialog, not its CSS
  d.snapshot = await page.locator('[data-neu-calm]').ariaSnapshot().catch((e) => 'ERR ' + e.message);
  d.srHasWait = /Everything else can wait/.test(d.snapshot);
  return d;
};
export const closeCalm = async (page) => { const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(700); } };
