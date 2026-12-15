// ─── LIGHT ACCENT A/B (measurement only; changes no product code) ───────────────────────────────────────────────────────────────
// The light theme took dark's accent on 12/11 (29bd5f5f5). This spec opens the app in light (and dark, for reference), and on each
// screen records every visible element's painted style (self + ::before + ::after) in three states:
//   NOW    today's tokens
//   ORIG   the accent family set to the pre-12/11 #2F86E8 on the document element (accent, accent-40/-80/-30/-70)
//   ORIG+F ORIG plus --neu-c-focus and --neu-c-focus-ring at #2F86E8 (what draws the rail's selected bar and every focus ring)
// then writes which elements differ, and PAINTED-pixel samples (a 4x screenshot) up the bottom edge of the chosen keys.
// Animations are frozen so a breathing LED cannot read as a difference. Never clicks a purchase / send / delete control.
import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { settled, dateIn, openSectionByName, openJumpTo, passRow } from './fixtures.mjs';
import { PNG } from './a11yKit.mjs';
import { colorsIn, family } from './laColor.mjs';

const test = base;
test.use({ deviceScaleFactor: 4 });
const OUT = new URL('../review-artifacts/light-accent/', import.meta.url).pathname;
const FULL = '/private/tmp/claude-501/s/510490168880/scratchpad/la-full/'; fs.mkdirSync(FULL, { recursive: true });
fs.mkdirSync(OUT + 'data', { recursive: true }); fs.mkdirSync(OUT + 'crops', { recursive: true });

const ORIG = { '--neu-c-accent': '#2F86E8', '--neu-status-now': '#2F86E8', '--neu-c-accent-40': 'rgba(47,134,232,.4)', '--neu-c-accent-80': 'rgba(47,134,232,.8)', '--neu-c-accent-30': 'rgba(47,134,232,.3)', '--neu-c-accent-70': 'rgba(47,134,232,.7)' };
const FOCUS = { '--neu-c-focus': '#2F86E8', '--neu-c-focus-ring': '#2F86E8' };
const VARIANTS = { now: {}, orig: ORIG, origF: { ...ORIG, ...FOCUS } };

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-la', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [
    { airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 },
    { airline: 'American', total: 655, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-am', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T06:10:00', arriveAt: dateIn(40) + 'T14:10:00', stops: 1, durationMin: 540 }] } };

const PROPS = ['backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'boxShadow', 'color', 'fill', 'stroke'];

// one pass over every visible element: self, ::before, ::after
const snapshot = (page) => page.evaluate((PROPS) => {
  const out = [];
  const desc = (e) => { const cls = (typeof e.className === 'string' ? e.className : '').trim().split(/\s+/).slice(0, 4).join('.'); return e.tagName.toLowerCase() + (cls ? '.' + cls : ''); };
  const where = (e) => { const bits = []; for (let a = e.parentElement, i = 0; a && i < 5; a = a.parentElement, i++) { const d = desc(a); if (/sheet|srail|shell|board|plate|card|yp-|dock|neu-/.test(d)) bits.push(d); } return bits.slice(0, 3).join(' < '); };
  const all = document.querySelectorAll('body *');
  all.forEach((e, idx) => {
    if (!e.getClientRects().length) return;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return;
    const gnd = (el, self) => { let base = [230, 233, 237]; const chain = []; for (let a = self ? el : el.parentElement; a; a = a.parentElement) chain.push(a); for (const a of chain.reverse()) { const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(a).backgroundColor); if (!m) continue; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const al = p.length > 3 ? p[3] : 1; if (al > 0) base = [0, 1, 2].map((k) => p[k] * al + base[k] * (1 - al)); } return base.map(Math.round); };
    const row = { i: idx, rw: +r.width.toFixed(1), rh: +r.height.toFixed(1), gP: gnd(e, false), gS: gnd(e, true), d: desc(e), w: where(e), t: (e.children.length ? '' : (e.textContent || '')).trim().slice(0, 24), dat: [...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).slice(0, 3).join(' ') };
    const cs = getComputedStyle(e); PROPS.forEach((p) => { row[p] = cs[p]; });
    for (const ps of ['::before', '::after']) { const pc = getComputedStyle(e, ps); if (pc.content && pc.content !== 'none' && pc.content !== 'normal') { PROPS.forEach((p) => { row[ps + p] = pc[p]; }); row[ps + 'w'] = pc.width; row[ps + 'h'] = pc.height; } }
    out.push(row);
  });
  return out;
}, PROPS);

// theme.js writes the real tokens as inline styles on the document element, so the first call remembers them and every later call
// writes either the override or that remembered value (never removes it).
const apply = (page, vars) => page.evaluate(([vars, all]) => { const s = document.documentElement.style; window.__laOrig ||= Object.fromEntries(all.map((k) => [k, s.getPropertyValue(k)]));
  for (const k of all) { const v = vars[k] !== undefined ? vars[k] : window.__laOrig[k]; if (v) s.setProperty(k, v); else s.removeProperty(k); } }, [vars, Object.keys({ ...ORIG, ...FOCUS })]);
// the page's CSP forbids an injected <style>; a constructable sheet is not an inline style, and any running animation is cancelled as well
const freeze = (page) => page.evaluate(() => { try { const sh = new CSSStyleSheet(); sh.replaceSync('*,*::before,*::after{animation:none !important;transition:none !important;caret-color:transparent !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; } catch (e) { /* fall through */ } document.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); });

const diff = (a, b) => { const bm = new Map(b.map((r) => [r.i, r])); const res = [];
  for (const r of a) { const o = bm.get(r.i); if (!o) continue; const ch = {};
    for (const k of Object.keys(r)) if (!['i', 'd', 'w', 't', 'dat', 'rw', 'rh', 'gP', 'gS'].includes(k) && r[k] !== o[k]) ch[k] = [r[k], o[k]];
    if (Object.keys(ch).length) res.push({ d: r.d, w: r.w, t: r.t, dat: r.dat, ch }); }
  return res; };

const cropOf = async (page, loc, name, pad = 6) => {
  const el = loc.first(); if (!(await el.count())) return null;
  await el.scrollIntoViewIfNeeded().catch(() => {});
  const b = await el.boundingBox(); if (!b) return null;
  const vp = page.viewportSize();
  const clip = { x: Math.max(0, Math.floor(b.x) - pad), y: Math.max(0, Math.floor(b.y) - pad), width: 0, height: 0 };
  clip.width = Math.min(vp.width - clip.x, Math.ceil(b.width) + 2 * pad); clip.height = Math.min(vp.height - clip.y, Math.ceil(b.height) + 2 * pad);
  const buf = await page.screenshot({ clip }); fs.writeFileSync(OUT + 'crops/' + name + '.png', buf);
  // painted pixels up the bottom edge, centered, and down the left edge, mid-height (device px; the screenshot is 4x)
  const png = PNG.sync.read(buf); const k = png.width / clip.width;
  const px = (x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
  const bx = (b.x - clip.x) + b.width * 0.5, by = (b.y - clip.y) + b.height, lx = b.x - clip.x, ly = (b.y - clip.y) + b.height / 2;
  const bottom = {}; for (const off of [-1, -0.5, 0.5, 1.5, 2.5, 3.5, 5, 8]) bottom[off] = px(bx * k, (by - off) * k);   // css px above the bottom edge (negative = below it)
  const left = {}; for (const off of [0.5, 1.5, 2.5, 3.5, 6]) left[off] = px((lx + off) * k, ly * k);
  return { bottom, left, w: Math.round(b.width), h: Math.round(b.height) };
};

const TARGETS = {
  cta: '[data-shell-cta] button:visible, .escreen.on .cta.big:visible, .cta.big:visible',
  sheetKey: '.sheet button:visible:not(:disabled)',
  railRow: '.srail .srail-place.on',
  railTile: '.srail .srail-g:has(.srail-prog) > .srail-row.on',
  planKey: '.yp-row:visible',
  led: '.neu-led:visible, .optdot:visible',
};
const SAFE = /buy|pay|purchase|charge|send|delete|remove|\$\d|sign|subscribe|checkout/i;

// every amber or blue light a snapshot paints: backgrounds, box-shadow layers, ::before / ::after, and amber/blue TEXT
const lightsOf = (snap) => { const out = [];
  for (const r of snap) for (const ps of ['', '::before', '::after']) {
    const bg = r[ps + 'backgroundColor'], sh = r[ps + 'boxShadow'], col = r[ps + 'color'];
    if (ps && bg === undefined) continue;
    const size = ps ? [parseFloat(r[ps + 'w']) || 0, parseFloat(r[ps + 'h']) || 0] : [r.rw, r.rh];
    const base = { i: r.i, ps, d: r.d, w: r.w, t: r.t, dat: r.dat, size, gP: r.gP, gS: r.gS };
    for (const c of colorsIn(bg)) { const f = family(c.rgb); if (f && c.a > 0.05) out.push({ ...base, kind: f, src: 'bg', rgb: c.rgb, a: c.a }); }
    if (sh && sh !== 'none') { const layers = sh.split(/,(?![^(]*\))/).map((x) => x.trim());
      for (const L of layers) for (const c of colorsIn(L)) { const f = family(c.rgb); if (!f || c.a < 0.05) continue;
        const nums = (L.slice(0, c.at) + ' ' + L.slice(L.indexOf(')', c.at) + 1)).replace(/inset/, '').match(/-?[\d.]+px/g) || []; const n = nums.map(parseFloat);
        out.push({ ...base, kind: f, src: 'shadow', rgb: c.rgb, a: c.a, inset: /inset/.test(L), ox: n[0] || 0, oy: n[1] || 0, blur: n[2] || 0, spread: n[3] || 0 }); } }
    if (!ps && r.t) for (const c of colorsIn(col)) { const f = family(c.rgb); if (f) out.push({ ...base, kind: f, src: 'text', rgb: c.rgb, a: c.a }); }
  }
  return out; };

const run = async (page, theme, vp, screen, shots) => {
  await freeze(page);
  await page.waitForTimeout(300);
  const snaps = {}; const sample = {};
  await apply(page, {}); await page.waitForTimeout(250);
  snaps.now = await snapshot(page);
  const lights = lightsOf(snaps.now);
  fs.writeFileSync(FULL + [theme, vp, screen].join('_') + '.json', JSON.stringify(snaps.now));
  // tag the first few distinct amber and blue lights so they can be photographed (pseudo-element lights are photographed through their owner)
  const pick = (kind) => { const seen = new Set(), res = []; for (const l of lights) { if (l.kind !== kind || l.src === 'text') continue; const k = l.d + l.ps + l.src; if (seen.has(k)) continue; seen.add(k); res.push(l.i); if (res.length >= 3) break; } return res; };
  const tagged = { amber: pick('amber'), blue: pick('blue') };
  await page.evaluate((t) => { const all = document.querySelectorAll('body *'); for (const k of Object.keys(t)) t[k].forEach((i, n) => all[i] && all[i].setAttribute('data-la-' + k, String(n))); }, tagged);
  const shots2 = { ...shots }; for (const k of Object.keys(tagged)) tagged[k].forEach((_, n) => { shots2[k + n] = `[data-la-${k}="${n}"]`; });
  for (const [v, vars] of Object.entries(VARIANTS)) {
    if (theme === 'dark' && v !== 'now') continue;
    await apply(page, vars); await page.waitForTimeout(250);
    if (v !== 'now') snaps[v] = await snapshot(page);
    for (const [tname, sel] of Object.entries(shots2)) {
      if (v !== 'now' && /^amber/.test(tname)) continue;
      let loc = page.locator(sel);
      if (tname === 'sheetKey') { const n = await loc.count(); let pick2 = -1; for (let i = 0; i < n; i++) { const t = (await loc.nth(i).textContent() || '').trim(); const lb = await loc.nth(i).getAttribute('aria-label') || ''; if (t && !SAFE.test(t + ' ' + lb) && !/^close$/i.test(t)) { pick2 = i; break; } } if (pick2 < 0) continue; loc = loc.nth(pick2); }
      const name = [theme, vp, screen, tname, v].join('_');
      const s = await cropOf(page, loc, name); if (s) (sample[tname] ||= {})[v] = s;
    }
  }
  await apply(page, {});
  const rec = { theme, vp, screen, count: snaps.now.length, lights, orig: snaps.orig ? diff(snaps.now, snaps.orig) : null, origF: snaps.origF ? diff(snaps.orig, snaps.origF) : null, sample, tagged };
  fs.writeFileSync(OUT + 'data/' + [theme, vp, screen].join('_') + '.json', JSON.stringify(rec));
  const n = (k) => lights.filter((l) => l.kind === k).length;
  console.log('LA', theme, vp, screen, 'visible', rec.count, 'amber', n('amber'), 'blue', n('blue'), 'accent-diff', rec.orig && rec.orig.length, 'focus-diff', rec.origF && rec.origF.length, 'samples', Object.keys(sample).join(','));
};

const boot = async (page, theme, vp) => {
  await page.setViewportSize(vp);
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
  await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.mouse.move(0, 0);
};

const tab = async (page, id, wide) => { await (wide ? page.locator(`[data-shell-place="${id}"]`) : page.locator(`[data-shell-tab="${id}"]`)).first().click(); await page.waitForTimeout(700); };
const closeSheet = async (page) => { if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); } };

for (const theme of ['light', 'dark']) {
  test(`light-accent A/B, ${theme}`, async ({ page }, ti) => {
    test.setTimeout(240_000);
    const wide = ti.project.name === 'desktop';
    const vp = wide ? { width: 1440, height: 900 } : { width: 390, height: 844 };
    const tag = wide ? '1440' : '390';
    page.setDefaultTimeout(10_000);
    await boot(page, theme, vp);
    const reached = [];
    const step = async (screen, fn, shots) => { try { await fn(); await run(page, theme, tag, screen, shots); reached.push(screen); } catch (e) { console.log('LA SKIP', theme, tag, screen, String(e.message).split('\n')[0]); } };

    await step('next', () => tab(page, 'next', wide), { cta: TARGETS.cta, railRow: TARGETS.railRow, led: TARGETS.led });
    await step('plan', () => tab(page, 'plan', wide), { railRow: TARGETS.railRow, railTile: TARGETS.railTile, planKey: TARGETS.planKey, led: TARGETS.led });
    await step('money', async () => { await tab(page, 'plan', wide); await page.locator('.yp-row').filter({ hasText: /money|budget/i }).first().click(); await page.waitForTimeout(700); }, { railRow: TARGETS.railRow, railTile: TARGETS.railTile, led: TARGETS.led });
    const row = (k) => page.locator(`.yp-row[data-yp-section="${k}"]`).first();
    // a Your plan row opens its page on a tap on a phone; on a desktop the first tap selects it and the second opens it. A row folded into "More" is
    // not visible, so it is tapped through the DOM (the same React onClick a finger reaches); what was on the page is dumped when it never opens.
    const openRow = async (k, done) => { await tab(page, 'plan', wide);
      for (let n = 0; n < 3; n++) { if (await page.locator(done).first().isVisible().catch(() => false)) break; await row(k).evaluate((el) => el.click()).catch(() => {}); await page.waitForTimeout(600); }
      try { await page.locator(done).first().waitFor({ timeout: 4000 }); } catch (e) { const keys = await page.evaluate(() => [...document.querySelectorAll('[data-yp-section]')].map((x) => x.getAttribute('data-yp-section') + (x.getClientRects().length ? '' : '(hidden)')).join(' ')); console.log('LA DUMP', k, keys); throw e; }
      await page.waitForTimeout(500); };
    await step('bookings', async () => { await closeSheet(page); await openRow('air', '[data-neu-flights]'); }, { sheetKey: '[data-neu-flights] button:visible:not(:disabled)', railRow: TARGETS.railRow, railTile: TARGETS.railTile });
    await step('ask', async () => { await closeSheet(page); await openRow('ask', '.sheet'); }, { sheetKey: TARGETS.sheetKey, led: TARGETS.led });
    await step('pass', async () => { await closeSheet(page); await openRow('pass', '.sheet'); }, { sheetKey: TARGETS.sheetKey });
    await step('invite', async () => { await closeSheet(page); await openRow('guests', 'button:has-text("Copy the invite"), [data-guests-kit]'); await page.getByRole('button', { name: /^(Copy the invite|Your invite)/ }).first().click(); await expect(page.locator('.sheet')).toBeVisible(); await page.waitForTimeout(600); }, { sheetKey: TARGETS.sheetKey, cta: TARGETS.cta });
    console.log('LA reached', theme, tag, reached.join(','));
    fs.writeFileSync(OUT + 'data/' + [theme, tag, 'reached'].join('_') + '.json', JSON.stringify(reached));
  });
}
