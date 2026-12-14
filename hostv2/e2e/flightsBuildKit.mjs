// Shared boot and measuring helpers for the flights Compare + Drafts redesign specs (canvas FD1-FD11). Not a spec.
// Boots a made-up trip, opens Bookings, pastes real Kayak text for drafts, or seeds kept fares straight into the saved plan.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { expect, settled, openSectionByName } from './fixtures.mjs';

const FX = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib', '__tests__', 'fixtures');
export const REAL = fs.readFileSync(path.join(FX, 'kayak-real-owner-paste-1adult.txt'), 'utf8');   // 10 options, "1 adult" on the page
export const NOCOUNT = fs.readFileSync(path.join(FX, 'kayak-bwi-cun.txt'), 'utf8');                // 3 options, no traveler count

export const DESKTOP = { w: 1440, h: 900 };
export const IPAD_P = { w: 820, h: 1180 };
export const IPAD_L = { w: 1180, h: 820 };
export const PHONE = { w: 390, h: 844 };

export const TRIP = { id: 'c-fb', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-01-15', endDate: '2027-01-20',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };

const AT = '2026-12-13T20:42:00Z';
// four kept fares with times, so the tab strip (3+ kept) and every answer exist; JetBlue has no return leg and no times (price only)
export const KEPT4 = [
  { airline: 'Delta', total: 683, source: 'duffel', searchedAt: AT, offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-01-15T07:05:00', arriveAt: '2027-01-15T09:20:00', stops: 0, durationMin: 195,
    back: { departAt: '2027-01-20T10:15:00', arriveAt: '2027-01-20T14:55:00', stops: 0, durationMin: 220 } },
  { airline: 'American', total: 655, source: 'duffel', searchedAt: AT, offerId: 'k-am', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-01-15T06:10:00', arriveAt: '2027-01-15T14:10:00', stops: 1, durationMin: 540,
    back: { departAt: '2027-01-20T12:30:00', arriveAt: '2027-01-20T20:50:00', stops: 1, durationMin: 440 } },
  { airline: 'JetBlue', total: 703, source: 'duffel', searchedAt: AT, offerId: 'k-jb', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-01-15T08:30:00', arriveAt: '2027-01-15T10:35:00', stops: 0, durationMin: 185,
    back: { departAt: '2027-01-20T11:40:00', arriveAt: '2027-01-20T16:10:00', stops: 0, durationMin: 210 } },
  { airline: 'Southwest', total: 729, source: 'duffel', searchedAt: AT, offerId: 'k-sw', expiresAt: '2099-01-01T00:00:00Z', departAt: '2027-01-15T09:15:00', arriveAt: '2027-01-15T15:55:00', stops: 1, durationMin: 460,
    back: { departAt: '2027-01-20T13:05:00', arriveAt: '2027-01-20T20:30:00', stops: 1, durationMin: 385 } },
];
export const withOptions = (opts, extra = {}) => ({ ...TRIP, flights: { ...TRIP.flights, options: opts, ...extra } });

export async function boot(page, { w, h, trip = TRIP, touch = false, theme = '' } = DESKTOP) {
  await page.setViewportSize({ width: w, height: h });
  const hits = [];
  page.on('request', (r) => { try { if (/kayak|skyscanner/i.test(new URL(r.url()).hostname)) hits.push(r.url()); } catch { /* data: urls */ } });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, trip);
  await page.goto('./?neu=1&noanalytics=1' + (theme ? '&theme=' + theme : '')); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  page.__hits = hits;
  return page.locator('[data-neu-flights]');
}
export const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-fb'));
export const stage = (fl) => fl.getAttribute('data-flights-stage');

// paste real text and land on Drafts
export async function pasteDrafts(page, fl, text = REAL) {
  await fl.getByLabel(/Paste a flight link/i).fill(text);
  await page.getByRole('button', { name: /Read these results/ }).click();
  await expect(fl).toHaveAttribute('data-flights-stage', 'pasted');
  await page.waitForTimeout(300);
}
export const rows = (fl) => fl.locator('[data-paste-draft]');
export const keptRows = (fl) => fl.locator('[data-fare-row]');

// computed size/colour helpers, run in the page
export const geometry = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: r.x, y: r.y, w: r.width, h: r.height, fs: parseFloat(cs.fontSize), fw: cs.fontWeight }; });

// WCAG contrast of every visible text node inside `scope` against the nearest opaque ancestor background
export const lowContrast = (page, scope, min = 4.5) => page.locator(scope).first().evaluate((root, min) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { let base = { r: 30, g: 32, b: 36 }; const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
    for (const e of chain.reverse()) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }; } return base; };
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim(); const el = n.parentElement;
    if (!t || !el || el.closest('[aria-hidden="true"], [inert]') || !el.getClientRects().length) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
    const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
    const a = fg.a; const eff = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
    const l1 = lum(eff); const l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const disabled = el.closest(':disabled, [aria-disabled="true"]');
    if (ratio < min && !disabled) out.push({ t: t.slice(0, 30), ratio: Math.round(ratio * 100) / 100 });
  }
  return out;
}, min);

// every visible control inside `scope` is at least 44px each way (the same rule as neuBoardMeasure.tapTargets, returned not asserted)
export const smallControls = (page, scope) => page.locator(scope).first().evaluate((root) => [...root.querySelectorAll('button, a[href], input, select, textarea, [role="tab"]')]
  .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && !el.closest('[inert]'))
  .map((el) => { const box = el.type === 'checkbox' && el.closest('label') ? el.closest('label') : el; const r = box.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((x) => x.h < 44 || x.w < 44));
