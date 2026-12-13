// Independent rescore probe for the calm top in the depth look (read-only measurement; writes JSON + screenshots).
import fs from 'node:fs';
import { test, settled, dateIn } from './fixtures.mjs';

const OUT = new URL('../review-artifacts/score-calm/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const VPS = [{ n: '390x844', w: 390, h: 844 }, { n: '820x1180', w: 820, h: 1180 }, { n: '1440x900', w: 1440, h: 900 }];
const guest = (n, rsvp = 'Maybe') => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = (over = {}) => ({ id: 'e2e-score-calm', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: dateIn(35), startTime: '14:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 1200, budget: [],
  dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => guest(n)), vendors: [], timeline: [], ...over });

const boot = async (page, vp, ev, { neu = true, theme = 'dark' } = {}) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1&noanalytics=1&theme=' + theme + (neu ? '&neu=1' : '')); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(500); }
  const tab = page.locator('[data-shell-tab="next"]');
  const side = page.getByRole('button', { name: 'Next step', exact: true });
  if (await tab.count()) await tab.first().click(); else if (await side.count()) await side.first().click();
  await page.waitForTimeout(600);
};

const MEASURE = () => {
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const root = document.querySelector('[data-neu-cm]');
  if (!root) return { present: false, body: document.body.innerText.slice(0, 500) };
  const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.95)) return c; } return [30, 32, 36]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const leaves = [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim());
  const text = leaves.map((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); const fg = rgb(cs.color);
    return { cls: typeof e.className === 'string' ? e.className : e.tagName, t: e.textContent.trim().slice(0, 60), fs: parseFloat(cs.fontSize), fw: cs.fontWeight, color: cs.color, cr: +ratio(fg, bgOf(e)).toFixed(2), top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), tt: cs.textTransform }; });
  const rr = root.getBoundingClientRect();
  const kids = [...root.children].map((e) => { const r = e.getBoundingClientRect(); return { cls: String(e.className).slice(0, 30), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width) }; });
  const gaps = kids.slice(1).map((k, i) => k.top - kids[i].bottom);
  const ctl = [...root.querySelectorAll('button, a[href], [role=button]')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; });
  const shadows = [...root.querySelectorAll('*')].map((e) => ({ c: String(e.className).slice(0, 30), s: getComputedStyle(e).boxShadow })).filter((x) => x.s && x.s !== 'none').map((x) => ({ c: x.c, inset: /inset/.test(x.s), s: x.s.slice(0, 70) }));
  const accentBg = [...root.querySelectorAll('*')].filter((e) => /77, 163, 255/.test(getComputedStyle(e).backgroundColor + getComputedStyle(e).backgroundImage + getComputedStyle(e).color)).map((e) => String(e.className).slice(0, 30));
  const cta = root.querySelector('.neu-af-cta'); const ccs = cta ? getComputedStyle(cta) : null;
  const led = root.querySelector('.neu-led'); const lcs = led ? getComputedStyle(led) : null;
  const pageW = { sw: document.documentElement.scrollWidth, iw: window.innerWidth, rootLeft: Math.round(rr.left), rootRight: Math.round(rr.right), rootTop: Math.round(rr.top), rootBottom: Math.round(rr.bottom), ih: window.innerHeight };
  return { present: true, text, kids, gaps, ctl, shadows, accentBg, cta: ccs ? { bg: ccs.backgroundImage.slice(0, 80), bgc: ccs.backgroundColor, color: ccs.color, fs: ccs.fontSize, fw: ccs.fontWeight } : null, led: lcs ? { bg: lcs.backgroundColor, w: lcs.width } : null, pageW, screen: document.body.innerText.slice(0, 1800), blockText: root.innerText };
};

test('measure the calm top', async ({ page }) => {
  test.setTimeout(240_000);
  const all = {};
  for (const theme of ['dark', 'light']) for (const vp of VPS) {
    await page.goto('about:blank'); await page.evaluate(() => { try { sessionStorage.clear(); } catch (e) {} });
    await boot(page, vp, base(), { theme });
    await page.screenshot({ path: OUT + `calm-${theme}-${vp.n}.png` });
    const el = page.locator('[data-neu-cm]');
    if (await el.count()) await el.screenshot({ path: OUT + `calm-${theme}-${vp.n}-block.png` });
    all[theme + '-' + vp.n] = await page.evaluate(MEASURE);
  }
  fs.writeFileSync(OUT + 'measure.json', JSON.stringify(all, null, 1));
});

const SEEDS = {
  A_calm_35d: base(),
  B_step_due_tomorrow: base({ timeline: [{ id: 't1', task: 'Buy the charcoal', leadDays: -34, done: false, owner: '', category: 'planning', phase: 'planning' }] }),
  C_no_date: base({ date: '' }),
  D_open_question_no_rain_plan: base({ rainPlan: '', foodChoices: {} }),
  E_event_tomorrow: base({ date: dateIn(1) }),
  F_event_in_3_days: base({ date: dateIn(3) }),
  G_step_overdue: base({ timeline: [{ id: 't1', task: 'Book the grill rental', leadDays: -40, done: false, owner: '', category: 'planning', phase: 'planning' }] }),
  H_overspend: base({ totalBudget: 100, budget: [{ id: 'b1', name: 'Food', estimate: 900, actual: 900, paid: 900 }] }),
  I_no_guests_listed: base({ guests: [], guestEstimate: 0 }),
  J_event_in_7d: base({ date: dateIn(7) }),
  K_event_in_60d: base({ date: dateIn(60) }),
};
for (const [k, ev] of Object.entries(SEEDS)) {
  test('honesty probe ' + k, async ({ page }) => {
    await boot(page, VPS[0], ev);
    const m = await page.evaluate(MEASURE);
    const ask = await page.evaluate(() => { const a = document.querySelector('h2.ask'); return a ? a.innerText : null; });
    const r = { calmPresent: m.present, head: m.present ? (m.text.find((t) => /neu-cm-head/.test(t.cls)) || {}).t : null, block: m.blockText || null, ask, body: m.present ? null : m.body, eventDate: ev.date };
    fs.writeFileSync(OUT + 'probe-' + k + '.json', JSON.stringify(r, null, 1));
    await page.screenshot({ path: OUT + 'probe-' + k + '.png' });
  });
}

test('old look unchanged, snapshot', async ({ page }) => {
  await boot(page, VPS[0], base(), { neu: false });
  fs.writeFileSync(OUT + 'old.json', JSON.stringify({ cp: await page.locator('.cp-head').innerText(), look: await page.locator('.cp-look').innerText(), neuCm: await page.locator('[data-neu-cm]').count(), prog: await page.locator('.cp-prog').count() }));
  await page.screenshot({ path: OUT + 'old-390x844.png' });
});
