// ─── THE LIT KEY'S LIP IS CLEAR IN LIGHT, AND DARK DID NOT MOVE (owner 12/14/2026; the lip only) ───────────────────────────────────
// Owner: the light along the bottom of panel buttons looks "a little desaturated". The lip was the accent at 40% = 1.33 to 1.35:1 against the key face.
//   light: the COMPOSITED lip (the accent layer's alpha over the painted face) on the decision card, the "Open" key, the invite sheet key, "Back to your
//          next step" and "Open your money" >= 1.8:1, at 1440x900, 390x844, 820x1180 and 1180x820 (touch on the iPads)
//   dark:  the same keys PAINT what they painted before the change (lightLipBaseline.json): the lit lip rows at the bottom, the lit rim just inside the
//          top and left edges (painted pixels at 4x, per-channel within DARK_TOL of 255) and the lip's contrast against the face (within 0.15). It was a compare
//          of the computed box-shadow STRINGS; that went red when the rim was respelled as a fan (12/15, same pixels at the straight edges), so it now
//          reads what is painted and cannot go stale on a respelling. It still fails when the lip or the rim is genuinely removed.
// LIGHTS_RECORD=1 records the baseline; LIGHTS_PHASE names the data file in review-artifacts/light-lip/data. A key that cannot be reached is listed, not skipped silently.
import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';
import { settled, dateIn, openShellMenu } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';
import { PNG } from './a11yKit.mjs';

const test = base;
test.use({ deviceScaleFactor: 4 });
const RECORD = process.env.LIGHTS_RECORD === '1';
const DARK_TOL = 6;
const PHASE = process.env.LIGHTS_PHASE || 'run';
const BASE = new URL('./lightLipBaseline.json', import.meta.url).pathname;
const CROPS = new URL('../review-artifacts/light-lip/crops/', import.meta.url).pathname;
const DATA = new URL('../review-artifacts/light-lip/data/', import.meta.url).pathname; fs.mkdirSync(DATA, { recursive: true });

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

// A DESTINATION WITH ONLY A TOWN IS ASKED FOR ITS VENUE (owner ruling 12/20/2026, 493cb0c10: the host answers "A private home"; the app never assumes it).
// The trip answers it, written by the app's own reader, so Next step still opens on the decision card these keys were measured on.
const { confirmVenue } = await loadRootLib('venueFor.js', { bundle: true });
Object.assign(TRIP, confirmVenue(TRIP, { kind: 'home' }));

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
const tab = async (page, id) => { await openShellMenu(page); const place = page.locator(`[data-shell-place="${id}"]`); await ((await place.count()) ? place : page.locator(`[data-shell-tab="${id}"]`)).first().click(); await page.waitForTimeout(700); };   // a rail where there is one (820 upright: behind its menu button, owner 12/26/2026), the tabs where there is not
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
// THE ROWS ARE COUNTED FROM THE PAINTED EDGE. The browser paints a box's edge on a whole css pixel; the box it reports can end on a part of one (it does under
// other fonts, 12/26/2026: the dark decision card at 390 read the page under itself as the lip, 98/255 off). paintedBox() is the box as painted.
const paintedBox = (b) => { const x = Math.round(b.x), y = Math.round(b.y); return { x, y, width: Math.round(b.x + b.width) - x, height: Math.round(b.y + b.height) - y }; };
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
  const p = paintedBox(b);
  const cx = p.x - clip.x + p.width * 0.5, bottom = p.y - clip.y + p.height;
  const face = px(cx, bottom - 5); const composite = over([77, 163, 255], alpha, face);
  const painted = Object.fromEntries([0.5, 1, 1.5, 2.5].map((o) => [o, toHex(px(cx, bottom - o))]));
  // the lit rim: painted pixels just inside the top edge (centered) and the left edge (mid height); straight edges only, the corner is aCornerIsSmooth's
  const top = p.y - clip.y, left = p.x - clip.x, cy = top + p.height * 0.5;
  const rim = { top: [0.5, 1.5].map((o) => toHex(px(cx, top + o))), left: [0.5, 1.5].map((o) => toHex(px(left + o, cy))) };
  return { alpha, face: toHex(face), lip: toHex(composite), contrast: +ratio(composite, face).toFixed(2), painted, rim, w: Math.round(b.width), h: Math.round(b.height) };
};

// every computed value that paints on the element and its two pseudos: the dark identity check reads these
const styleOf = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const out = {};
  for (const ps of [null, '::before', '::after']) { const cs = getComputedStyle(e, ps); if (ps && (!cs.content || cs.content === 'none' || cs.content === 'normal')) continue;
    out[ps || 'self'] = { bg: cs.backgroundColor, bgi: cs.backgroundImage, sh: cs.boxShadow, color: cs.color, w: cs.width, h: cs.height }; }
  return out; }, sel);

const collect = async (page, theme, wide) => {
  const M = { theme, reached: [], unreached: [], lips: {}, styles: {}, measured: {} };
  await freeze(page); await page.waitForTimeout(300);
  const reach = async (name, fn) => { try { const r = await fn(); if (r) M.reached.push(name); else M.unreached.push(name + ' (no lit key)'); } catch (e) { M.unreached.push(name + ' (' + String(e.message).split('\n')[0].slice(0, 80) + ')'); } };
  const lipFor = async (name, scope) => { const label = await findLit(page, scope); if (!label) return false; M.lips[name] = { label, ...(await lipOf(page, '[data-ll-key]', `${theme}_${page.viewportSize().width}_${name}`)) }; M.styles[name] = await styleOf(page, '[data-ll-key]'); const l = M.lips[name]; M.measured[name] = { contrast: l.contrast, lip: l.painted, rim: l.rim }; return true; };
  const row = (k) => page.locator(`.yp-row[data-yp-section="${k}"]`).first();
  const openRow = async (k, done) => { await tab(page, 'plan', wide);
    for (let n = 0; n < 3; n++) { if (await page.locator(done).first().isVisible().catch(() => false)) break; await row(k).evaluate((el) => el.click()).catch(() => {}); await page.waitForTimeout(600); }
    await page.locator(done).first().waitFor({ timeout: 4000 }); await page.waitForTimeout(500); await freeze(page); };
  await reach('decisionCard', async () => { await tab(page, 'next', wide); await page.waitForTimeout(300); await freeze(page); return lipFor('decisionCard', '.decopt.pick, .decopt'); });
  await reach('open', async () => { await tab(page, 'plan', wide); await page.waitForTimeout(400); await freeze(page); return lipFor('open', '.neu-af-cta.neu-dp-key, .neu-dp-key'); });
  await reach('backToPlan', async () => { await openRow('budget', '[data-part], .partpage, .gk'); await freeze(page); return lipFor('backToPlan', '.neu-handoff-go'); });
  await reach('openYourMoney', async () => { await closeSheet(page); await openRow('ask', '[data-ask-well], .neu-ak-q');
    await page.locator('.neu-ak-in[aria-label="Your question"]').first().fill('will $2,000 cover it?'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); await freeze(page);
    return lipFor('openYourMoney', 'button.mini, .neu-ak-card button, [data-ask-card] button'); });
  await reach('inviteSheet', async () => { await boot(page, theme, page.viewportSize(), '&open=invite'); await freeze(page);
    await page.locator('[data-copy-invite] .link').first().click(); await page.getByRole('dialog', { name: 'Copy the invite' }).waitFor({ timeout: 5000 }); await page.waitForTimeout(500); await freeze(page);
    return lipFor('inviteSheet', '[role="dialog"] button'); });
  return M;
};

// THE GUARD FOR paintedBox(): the same key, ended on each part of a pixel, reads the same lip rows. Fails on a read taken from the unsnapped box.
test('the lip rows are read from the painted edge, wherever the key ends inside a pixel', async ({ browser }, ti) => {
  test.skip(ti.project.name !== 'mobile', 'one project: the reader is shared');
  const vp = { width: 390, height: 844 };
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 4, baseURL: ti.project.use.baseURL });
  const page = await ctx.newPage(); page.setDefaultTimeout(10_000);
  await boot(page, 'dark', vp); await freeze(page); await tab(page, 'next'); await freeze(page);
  expect(await findLit(page, '.decopt.pick, .decopt'), 'premise: the decision card is lit').not.toBeNull();
  const key = page.locator('[data-ll-key]');
  const height = (await key.boundingBox()).height, ends = new Set(), reads = [];
  for (const grow of [0, 0.25, 0.5, 0.75]) for (const drop of [0, 0.3, 0.5]) {
    await key.evaluate((e, [h, t]) => { e.style.height = h + 'px'; e.style.marginTop = t + 'px'; }, [height + grow, drop]);
    const r = await lipOf(page, '[data-ll-key]', 'edge'), b = await key.boundingBox();
    ends.add(((b.y + b.height) % 1).toFixed(2)); reads.push(r.painted);
  }
  expect(ends.size, 'premise: the key ended on several different parts of a pixel').toBeGreaterThan(4);
  // the lit rows are the lit color and the row past the lip is not, at every one of them (a channel or two of the face's gradient apart)
  const near = (a, b) => Math.max(...hex(a).map((v, i) => Math.abs(v - hex(b)[i]))) <= DARK_TOL;
  for (const r of reads) for (const o of Object.keys(reads[0])) expect(near(r[o], reads[0][o]), `row ${o}px up reads ${r[o]}, at rest ${reads[0][o]}`).toBe(true);
  await ctx.close();
});

const SIZES = [['1440', { width: 1440, height: 900 }, true, 'desktop', false], ['390', { width: 390, height: 844 }, false, 'mobile', false], ['820', { width: 820, height: 1180 }, true, 'desktop', true], ['1180', { width: 1180, height: 820 }, true, 'desktop', true]];
for (const [tag, vp, wide, project, touch] of SIZES) {
  test(`the lip in light and dark at ${tag}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== project, 'one project per size');
    test.setTimeout(300_000);
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 4, hasTouch: touch, baseURL: ti.project.use.baseURL });
    const page = await ctx.newPage(); page.setDefaultTimeout(10_000);
    const key = project + tag;
    const runTheme = async (theme) => { await boot(page, theme, vp); const M = await collect(page, theme, wide); return M; };
    const L = await runTheme('light'); const D = await runTheme('dark');
    fs.writeFileSync(DATA + `${PHASE}_${tag}.json`, JSON.stringify({ L, D }, null, 1));
    console.log('LL reached', tag, 'light:', L.reached.join(','), '| not reached:', L.unreached.join('; '));
    console.log('LL lips', tag, JSON.stringify(Object.fromEntries(Object.entries(L.lips).map(([k, v]) => [k, v.lip + ' on ' + v.face + ' ' + v.contrast + ':1']))));
    if (RECORD) { const all = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {}; all[key] = { dark: D.measured, recordedFrom: 'the bafab878a build (before the rim fan), painted at DPR 4' }; fs.writeFileSync(BASE, JSON.stringify(all, null, 1)); }
    expect.soft(L.reached.length, 'at least the decision card and the invite sheet key are reached').toBeGreaterThanOrEqual(2);
    for (const [name, v] of Object.entries(L.lips)) expect.soft(v.contrast, `light ${name} lip ${v.lip} on face ${v.face}`).toBeGreaterThanOrEqual(1.8);
    if (!RECORD) {
      const B = JSON.parse(fs.readFileSync(BASE, 'utf8'))[key].dark;
      expect.soft(Object.keys(D.measured).sort(), 'the same dark keys are reached as in the baseline').toEqual(Object.keys(B).sort());
      const diffs = {};
      for (const [name, b] of Object.entries(B)) { const m = D.measured[name]; if (!m) continue;
        const d = (xs, ys) => Math.max(...xs.map((x, i) => Math.max(...hex(x).map((v, c) => Math.abs(v - hex(ys[i])[c])))));
        const lipD = d(Object.values(m.lip), Object.values(b.lip)), rimD = d([...m.rim.top, ...m.rim.left], [...b.rim.top, ...b.rim.left]);
        diffs[name] = { lipPx: lipD, rimPx: rimD, contrast: +Math.abs(m.contrast - b.contrast).toFixed(2) };
        expect.soft(lipD, `dark ${name}: the painted lip rows are within ${DARK_TOL}/255 of the baseline`).toBeLessThanOrEqual(DARK_TOL);
        expect.soft(rimD, `dark ${name}: the painted lit rim (top and left edge) is within ${DARK_TOL}/255 of the baseline`).toBeLessThanOrEqual(DARK_TOL);
        expect.soft(diffs[name].contrast, `dark ${name}: the lip contrast is within 0.15 of the baseline`).toBeLessThanOrEqual(0.15);
      }
      console.log('LLDIFF', tag, JSON.stringify(diffs));
    }
    await ctx.close();
  });
}
