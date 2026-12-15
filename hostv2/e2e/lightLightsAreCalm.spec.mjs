// ─── THE LIGHTS IN LIGHT ARE CALM, AND DARK DID NOT MOVE (owner 12/14/2026) ─────────────────────────────────────────────────────────
// Owner: in light, the light along the bottom of panel buttons and the nav selection look "a little desaturated from where they started",
// and "the first I'm noticing is the amber". Independent measurement (docs/audits/2026-12-14_LIGHT_ACCENT.md): the lip is the accent at 40%
// = 1.36:1 against the key face, and the amber status dot is a lit bead (fill + dark ring + highlight) that out-shouts it.
//   (a) light: the COMPOSITED lip (painted pixels, 4x) on the Next step key, a decision card, the "Open" key and a sheet key >= 1.8:1 vs the key face
//   (b) light: the amber dot >= 2.0:1 vs page, well, key face and rail; OKLCH chroma <= 0.13; no painted ring wider than 0
//   (c) light: on Next step the amber's area-weighted salience (chroma x contrast x area) is not above the blue lip's
//   (d) dark: the computed styles of the same elements equal the baseline recorded from live BEFORE the change (lightLightsBaseline.json)
//   (e) light: the rail's selected bar is still #1762B7 at 4.97:1
// LIGHTS_RECORD=1 records the dark baseline (and the raw light numbers); LIGHTS_PHASE=before|after names the data file in review-artifacts/light-lights/data.
import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { PNG } from './a11yKit.mjs';

const test = base;
test.use({ deviceScaleFactor: 4 });
const RECORD = process.env.LIGHTS_RECORD === '1';
const PHASE = process.env.LIGHTS_PHASE || 'run';
const BASE = new URL('./lightLightsBaseline.json', import.meta.url).pathname;
const CROPS = new URL('../review-artifacts/light-lights/crops/', import.meta.url).pathname;
const DATA = new URL('../review-artifacts/light-lights/data/', import.meta.url).pathname; fs.mkdirSync(DATA, { recursive: true });

// ── color math: sRGB hex, WCAG contrast, OKLCH chroma ──
const hex = (c) => { const m = String(c).trim(); if (m[0] === '#') { const h = m.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); } return (m.match(/[\d.]+/g) || []).slice(0, 3).map(Number); };
const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const oklch = (c) => { const [r, g, b] = c.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 }; };
const over = (fg, a, bg) => fg.map((v, i) => v * a + bg[i] * (1 - a));

// ── the same seeded trip the measurement used (BWI to Cancun, flights kept, six guests, pass required) ──
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-ll', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [
    { airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 },
    { airline: 'American', total: 655, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-am', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T06:10:00', arriveAt: dateIn(40) + 'T14:10:00', stops: 1, durationMin: 540 }] } };

const boot = async (page, theme, vp, query = '') => {
  await page.setViewportSize(vp);
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
  await page.goto('./?neu=1&noanalytics=1' + query + '&theme=' + theme); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await page.mouse.move(0, 0);
};
const freeze = (page) => page.evaluate(() => { try { const sh = new CSSStyleSheet(); sh.replaceSync('*,*::before,*::after{animation:none !important;transition:none !important;caret-color:transparent !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; } catch (e) { /* fall through */ } document.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); });
const tab = async (page, id, wide) => { await (wide ? page.locator(`[data-shell-place="${id}"]`) : page.locator(`[data-shell-tab="${id}"]`)).first().click(); await page.waitForTimeout(700); };
const closeSheet = async (page) => { if (await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); } };

// A lit key is one whose box-shadow carries the accent lip: rgba(77, 163, 255, a) 0px -2px 0px 0px inset.
const LIT = /rgba\(77, 163, 255, [\d.]+\) 0px -2px 0px 0px inset/;
const SAFE = /buy|pay|purchase|charge|send|delete|remove|\$\d|sign|subscribe|checkout|close/i;

// The first visible, enabled, LIT key inside `scope` whose words are not a purchase / send / delete / close.
const findLit = (page, scope) => page.evaluate(([scope, litSrc, safeSrc]) => {
  const LIT = new RegExp(litSrc), SAFE = new RegExp(safeSrc, 'i');
  const els = [...document.querySelectorAll(scope)].filter((e) => e.getClientRects().length && !e.disabled);
  for (const e of els) { const t = (e.textContent || '') + ' ' + (e.getAttribute('aria-label') || ''); if (SAFE.test(t)) continue;
    e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height - 6); if (!top || !(e === top || e.contains(top))) continue;
    if (LIT.test(getComputedStyle(e).boxShadow)) { document.querySelectorAll('[data-ll-key]').forEach((x) => x.removeAttribute('data-ll-key')); e.setAttribute('data-ll-key', '1'); return (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) || e.className; } }
  return null; }, [scope, LIT.source, SAFE.source]);

// The lip, COMPOSITED: the accent layer's alpha (read from the key's computed box-shadow) laid over the face the key paints just above its bottom edge (a 4x
// screenshot, 5 css px up, centered: the key face is a gradient, so the pixel beside the lip is the honest ground). The painted lip rows (0.5 to 2.5 css px up)
// are reported beside it, and the crop is saved. The assertion reads the composite; the painted rows are evidence (an edge or border can sit in the last row).
const lipOf = async (page, sel, name) => {
  const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded().catch(() => {});
  const b = await el.boundingBox(); if (!b) return null;
  const alpha = await el.evaluate((e) => { const m = /rgba\(77, 163, 255, ([\d.]+)\) 0px -2px 0px 0px inset/.exec(getComputedStyle(e).boxShadow); return m ? +m[1] : null; });
  const vp = page.viewportSize(); const pad = 6;
  const clip = { x: Math.max(0, Math.floor(b.x) - pad), y: Math.max(0, Math.floor(b.y) - pad), width: 0, height: 0 };
  clip.width = Math.min(vp.width - clip.x, Math.ceil(b.width) + 2 * pad); clip.height = Math.min(vp.height - clip.y, Math.ceil(b.height) + 2 * pad);
  const buf = await page.screenshot({ clip }); const png = PNG.sync.read(buf); const k = png.width / clip.width;
  fs.mkdirSync(CROPS, { recursive: true }); fs.writeFileSync(CROPS + `${PHASE}_${name}.png`, buf);
  const px = (x, y) => { const i = (Math.round(y * k) * png.width + Math.round(x * k)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
  const cx = b.x - clip.x + b.width * 0.5, bottom = b.y - clip.y + b.height;
  const face = px(cx, bottom - 5); const composite = over([77, 163, 255], alpha, face);
  const painted = Object.fromEntries([0.5, 1, 1.5, 2.5].map((o) => [o, toHex(px(cx, bottom - o))]));
  return { alpha, face: toHex(face), lip: toHex(composite), contrast: +ratio(composite, face).toFixed(2), painted, w: Math.round(b.width), h: Math.round(b.height) };
};

// every computed value that paints on the element and its two pseudos: the dark identity check reads these
const styleOf = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const out = {};
  for (const ps of [null, '::before', '::after']) { const cs = getComputedStyle(e, ps); if (ps && (!cs.content || cs.content === 'none' || cs.content === 'normal')) continue;
    out[ps || 'self'] = { bg: cs.backgroundColor, bgi: cs.backgroundImage, sh: cs.boxShadow, color: cs.color, w: cs.width, h: cs.height }; }
  return out; }, sel);

const tokens = (page) => page.evaluate(() => { const cs = getComputedStyle(document.documentElement), v = (k) => cs.getPropertyValue(k).trim(); const rail = document.querySelector('.srail');
  return { page: v('--neu-c-page'), well: v('--neu-c-well'), face: v('--neu-c-key-face'), faceStops: (v('--neu-c-key-face').match(/#[0-9A-Fa-f]{6}/g) || []), rail: rail ? getComputedStyle(rail).backgroundColor : null, needs: v('--neu-status-needs'), ring: v('--neu-c-led-warn-ring'), focus: v('--neu-c-focus') }; });

// The amber status dots on a screen, painted: fill, every non-glow ring (a spread shadow with no blur), size.
const amberDots = (page) => page.evaluate(() => {
  const found = []; const seen = new Set();
  for (const sel of ['.card .card-top .of', '.pill-note', '.ef-row', '.neu-light.is-needs', '.neu-light.is-late']) for (const e of document.querySelectorAll(sel)) {
    if (!e.getClientRects().length || seen.has(e)) continue; seen.add(e);
    for (const ps of sel.startsWith('.neu-light') ? [null] : ['::before']) { const cs = getComputedStyle(e, ps); if (ps && (!cs.content || cs.content === 'none')) continue;
      const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor); if (!m) continue; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if ((p.length > 3 ? p[3] : 1) < 0.5) continue;
      found.push({ sel: sel + (ps || ''), bg: cs.backgroundColor, sh: cs.boxShadow, w: parseFloat(cs.width), h: parseFloat(cs.height) }); } }
  return found; });
// split a computed box-shadow into layers: { color, x, y, blur, spread, inset }
const layers = (sh) => (sh && sh !== 'none' ? sh.split(/,(?![^(]*\))/).map((s) => s.trim()).map((s) => { const col = /rgba?\([^)]+\)/.exec(s); const rest = s.replace(col ? col[0] : '', ''); const n = (rest.match(/-?[\d.]+px/g) || []).map(parseFloat);
  const c = col ? (col[0].match(/[\d.]+/g) || []).map(Number) : [0, 0, 0, 0]; return { rgb: c.slice(0, 3), a: c.length > 3 ? c[3] : 1, x: n[0] || 0, y: n[1] || 0, blur: n[2] || 0, spread: n[3] || 0, inset: /inset/.test(s) }; }) : []);
// a painted ring: an outer spread shadow with no blur and some alpha, at least 1px wide, that is not a hairline seat
const ringsOf = (sh) => layers(sh).filter((l) => !l.inset && l.blur === 0 && l.spread > 0 && l.a > 0.05).map((l) => ({ w: l.spread, hex: toHex(l.rgb), a: l.a }));
// an inset highlight on the lens: a white-ish inset shadow with an offset (the specular point)
const highlightsOf = (sh) => layers(sh).filter((l) => l.inset && (l.x > 0 || l.y > 0) && lum(l.rgb) > 0.6 && l.a > 0.05);

const collect = async (page, theme, wide) => {
  const M = { theme, reached: [], unreached: [], lips: {}, styles: {} };
  await freeze(page); await page.waitForTimeout(300);
  const reach = async (name, fn) => { try { const r = await fn(); if (r) M.reached.push(name); else M.unreached.push(name + ' (no lit key)'); } catch (e) { M.unreached.push(name + ' (' + String(e.message).split('\n')[0].slice(0, 80) + ')'); } };
  const lipFor = async (name, scope, styleSel) => { const label = await findLit(page, scope); if (!label) return false; M.lips[name] = { label, ...(await lipOf(page, '[data-ll-key]', `${theme}_${wide ? 'desktop' : 'mobile'}_${name}`)) }; if (styleSel !== false) M.styles[name] = await styleOf(page, '[data-ll-key]'); return true; };

  // Next step: the primary key, the amber dots, the rail's selected bar, the tokens
  await reach('next-cta', async () => { await tab(page, 'next', wide); await page.waitForTimeout(300); await freeze(page); return lipFor('nextCta', '.cta.decopt-go, .cta.big, [data-shell-cta] button'); });
  M.tokens = await tokens(page);
  M.dots = await amberDots(page); M.styles.dots = M.dots;
  if (wide) { M.styles.railBar = await page.evaluate(() => { const e = document.querySelector('.srail .srail-place.on'); if (!e) return null; const cs = getComputedStyle(e, '::before'); return { bg: cs.backgroundColor, w: cs.width, h: cs.height }; });
    M.tokens.railBg = await page.evaluate(() => { const r = document.querySelector('.srail'); return r ? getComputedStyle(r).backgroundColor : null; }); }
  // a blue-lip salience inventory on Next step: every lit key's lip width x 2px, chroma and contrast from the painted lip
  M.nextLits = await page.evaluate((litSrc) => { const LIT = new RegExp(litSrc); return [...document.querySelectorAll('button, a, .decopt')].filter((e) => e.getClientRects().length && LIT.test(getComputedStyle(e).boxShadow)).map((e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width) }; }); }, LIT.source);

  // The decision card ("our pick") on Next step, when this plan has one
  await reach('decision-card', async () => lipFor('decisionCard', '.decopt.pick, .decopt'));
  // Your plan: the "Open" key in the detail panel (a wide screen)
  await reach('plan-open', async () => { await tab(page, 'plan', wide); await page.waitForTimeout(400); await freeze(page); return lipFor('open', '.neu-af-cta.neu-dp-key, .neu-dp-key'); });
  // The sheets, each through its own door: the Ask place, ?open=invite then "Copy the invite", ?open=pass
  const row = (k) => page.locator(`.yp-row[data-yp-section="${k}"]`).first();
  await reach('ask-sheet', async () => { await closeSheet(page); await tab(page, 'plan', wide);
    for (let n = 0; n < 3; n++) { if (await page.locator('[data-ask-well], .neu-ak-q').first().isVisible().catch(() => false)) break; await row('ask').evaluate((el) => el.click()).catch(() => {}); await page.waitForTimeout(600); }
    await page.locator('[data-ask-well], .neu-ak-q').first().waitFor({ timeout: 4000 }); await page.waitForTimeout(500); await freeze(page);
    return lipFor('askSheet', '[data-ask-well] button, .neu-ak-q button, .neu-ak-card button, [role="dialog"] button, .sheet button'); });
  const REACH = [];
  M.reachNotes = REACH;
  await reach('invite-sheet', async () => { await boot(page, theme, page.viewportSize(), '&open=invite'); await freeze(page);
    await page.locator('[data-copy-invite] .link').first().click(); await page.getByRole('dialog', { name: 'Copy the invite' }).waitFor({ timeout: 5000 }); await page.waitForTimeout(500); await freeze(page);
    return lipFor('inviteSheet', '[role="dialog"] button'); });
  await reach('pass-sheet', async () => { await boot(page, theme, page.viewportSize(), '&open=pass'); await freeze(page); await page.locator('.sheet, [role="dialog"]').first().waitFor({ timeout: 5000 }); await page.waitForTimeout(500); await freeze(page);
    return lipFor('passSheet', '[role="dialog"] button, .sheet button'); });
  return M;
};

for (const project of ['desktop', 'mobile']) {
  test(`the lights in light and dark, ${project}`, async ({ page }, ti) => {
    test.skip(ti.project.name !== project, 'one project per test');
    test.setTimeout(300_000);
    page.setDefaultTimeout(10_000);
    const wide = project === 'desktop';
    const vp = wide ? { width: 1440, height: 900 } : { width: 390, height: 844 };
    await boot(page, 'light', vp); const L = await collect(page, 'light', wide);
    await boot(page, 'dark', vp); const D = await collect(page, 'dark', wide);
    fs.writeFileSync(DATA + `${PHASE}_${project}.json`, JSON.stringify({ L, D }, null, 1));
    console.log('LL reached', project, 'light:', L.reached.join(','), '| not reached:', L.unreached.join('; '));
    console.log('LL lips', project, JSON.stringify(Object.fromEntries(Object.entries(L.lips).map(([k, v]) => [k, v.lip + ' on ' + v.face + ' ' + v.contrast + ':1']))));
    if (RECORD) {
      const all = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
      all[project] = { dark: D.styles, darkTokens: D.tokens, lightRailBar: L.styles.railBar || null, recordedFrom: 'origin/neu-preview 0f7849681 (live), before the change' };
      fs.writeFileSync(BASE, JSON.stringify(all, null, 1));
    }

    // (a) the lip, composited, in light
    for (const name of ['nextCta', 'decisionCard', 'open', 'askSheet', 'inviteSheet', 'passSheet']) {
      const v = L.lips[name]; if (!v) { if (name === 'nextCta') expect(v, `${name} must be reachable`).toBeTruthy(); continue; }
      if (name === 'open' && !wide) continue;
      expect.soft(v.contrast, `light ${name} lip ${v.lip} on face ${v.face}`).toBeGreaterThanOrEqual(1.8);
    }
    // (b) the amber dot in light
    expect.soft(L.dots.length, 'an amber dot is on the Next step screen').toBeGreaterThan(0);
    const T = L.tokens; const grounds = { page: hex(T.page), well: hex(T.well), ...Object.fromEntries(T.faceStops.map((f, i) => ['face' + i, hex(f)])), ...(wide && L.tokens.railBg ? { rail: hex(L.tokens.railBg) } : {}) };
    for (const d of L.dots) {
      const fill = hex(d.bg); const o = oklch(fill);
      for (const [gname, gc] of Object.entries(grounds)) expect.soft(ratio(fill, gc), `amber ${d.sel} ${toHex(fill)} vs ${gname} ${toHex(gc)}`).toBeGreaterThanOrEqual(2.0);
      expect.soft(o.C, `amber ${d.sel} OKLCH chroma`).toBeLessThanOrEqual(0.13);
      expect.soft(ringsOf(d.sh), `amber ${d.sel} painted rings ${d.sh}`).toEqual([]);
      expect.soft(highlightsOf(d.sh), `amber ${d.sel} specular highlight ${d.sh}`).toEqual([]);
    }
    // (c) on Next step the amber is not louder than the blue lip, chroma x contrast x area (no hue term; the side-by-side crop is the other half)
    const pageC = hex(T.page);
    const score = (rgb, area, ground) => oklch(rgb).C * ratio(rgb, ground) * area;
    const amber = L.dots.reduce((s, d) => s + score(hex(d.bg), Math.PI / 4 * d.w * d.h, pageC), 0);
    const nl = L.lips.nextCta; const blue = nl ? score(hex(nl.lip), nl.w * 2, hex(nl.face)) : 0;
    console.log('LL salience', project, 'amber', amber.toFixed(1), 'blue lip', blue.toFixed(1));
    expect.soft(amber, 'amber score vs the Next step key lip').toBeLessThanOrEqual(blue);
    // (d) dark did not move
    const B = JSON.parse(fs.readFileSync(BASE, 'utf8'))[project];
    expect.soft(D.styles, 'dark computed styles equal the live baseline').toEqual(B.dark);
    expect.soft(D.tokens, 'dark tokens equal the live baseline').toEqual(B.darkTokens);
    // (e) the rail's selected bar is unchanged
    if (wide) { const bar = L.styles.railBar; expect.soft(toHex(hex(bar.bg))).toBe('#1762B7'); expect.soft(+ratio(hex(bar.bg), hex(L.tokens.railBg)).toFixed(2)).toBeCloseTo(4.97, 1); expect.soft(L.styles.railBar).toEqual(B.lightRailBar); }
  });
}
