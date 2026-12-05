// #497 (gray text 7:1, v2026.12.05.14) live check, read-only on hostv2, signed out (every non-GET aborted; Sentry /
// Turnstile listed, not counted). E2E_TEST_ plan with guests, local only. At 390 and 1194, light and dark:
//  T  token values on :root — --muted, --ink-soft (expected light #4C463E / #2F4251, dark #BDBFC2 / #BBCCDD); --steel and
//     the CTA background recorded (compared with the pre-fix record by hand: must be unchanged); in the Guests kit,
//     --ink-2 recorded (expected ink at 84%)
//  C  on Next step, Your plan and the Guests kit: every visible text node whose colour is gray (low chroma, not the page's
//     ink) has contrast ≥ 7:1 against the colour actually behind it (ancestor backgrounds composited; text alpha blended);
//     nodes over images / gradients are skipped and counted
//  S  status chips: their colours recorded and a screenshot kept (distinct from gray: chroma > gray threshold)
//  E  0 page errors, 0 app sends
// Usage: node livecheck/b497.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b497';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EV = { id: 'e2e-test-gray', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', date: dateIn(20), startTime: '18:00', startTimeSource: 'host',
  venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA', guestMode: 'list', guestEstimate: 4, guestCountSource: 'host', hostName: 'Dana Test',
  vendors: [], budget: [], timeline: [], totalBudget: 300,
  guests: [{ id: 'g1', name: 'Casey Test', email: 'casey.test@example.com', rsvp: 'yes' }, { id: 'g2', name: 'Robin Test', phone: '(555) 010-0142', rsvp: 'no' }, { id: 'g3', name: 'Avery Test', email: 'avery.test@example.com' }] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

const SWEEP = (scopeSel) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const chroma = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
  const same = (a, b) => a && b && Math.abs(a.r - b.r) < 2 && Math.abs(a.g - b.g) < 2 && Math.abs(a.b - b.b) < 2;
  const resolve = (host, v) => { const d = document.createElement('span'); d.style.color = `var(${v})`; d.style.display = 'none'; host.appendChild(d); const c = parse(getComputedStyle(d).color); d.remove(); return c; };
  // Backgrounds behind el: composite ancestor colours down to the first opaque one; an ancestor gradient (before that)
  // contributes each of its colour stops (worst one wins); a url() image makes the node unmeasurable.
  const bgsOf = (el) => { const stack = []; let stops = null, gradOwn = null, url = false;
    for (let a = el; a; a = a.parentElement) { const cs = getComputedStyle(a); const bi = cs.backgroundImage; const c = parse(cs.backgroundColor);
      if (bi && bi !== 'none') { if (/url\(/.test(bi)) url = true;
        else { const s2 = (bi.match(/rgba?\([^)]+\)/g) || []).map(parse).filter(Boolean); if (s2.length) { stops = s2; gradOwn = c && c.a > 0 ? c : null; break; } } }
      if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } }
    let base = parse(getComputedStyle(document.body).backgroundColor); if (!base || base.a < 1) base = { r: 255, g: 255, b: 255, a: 1 };
    const comp = (b0) => { let x = b0; for (let i = stack.length - 1; i >= 0; i--) x = stack[i].a >= 1 ? stack[i] : over(stack[i], x); return x; };
    /* a gradient nearer than any opaque colour is what is behind: each stop (over the gradient element's own bg colour,
       else the page) is a base; the nearer translucent layers composite over it; the worst ratio wins */
    if (stops) { const under = gradOwn && gradOwn.a >= 1 ? gradOwn : base; return { bgs: stops.map((s) => comp(s.a >= 1 ? s : over(s, under))), url }; }
    return { bgs: [comp(base)], url }; };
  const root = scopeSel ? document.querySelector(scopeSel) : document.body; if (!root) return { missing: scopeSel };
  const tok = { muted: resolve(root, '--muted'), inkSoft: resolve(root, '--ink-soft'), ink2: resolve(root, '--ink-2'), ink: resolve(root, '--ink') };
  const seen = new Set(); const low = []; let gray = 0, skipped = 0; const byTok = { muted: 0, inkSoft: 0, ink2: 0, other: 0 };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    if (el.closest('[aria-hidden="true"], .sr-only, .visually-hidden')) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const kind = same(fg, tok.muted) ? 'muted' : same(fg, tok.inkSoft) ? 'inkSoft' : same(fg, tok.ink2) ? 'ink2' : (chroma(fg) <= 24 && !same(fg, tok.ink) && !(fg.r > 225 && fg.g > 225 && fg.b > 225) /* near-white = CTA label, not gray */ && !(fg.r < 10 && fg.g < 10 && fg.b < 10)) ? 'other' : null;
    if (!kind) continue;
    const { bgs, url } = bgsOf(el); if (url) { skipped++; continue; }
    gray++; byTok[kind]++;
    const k = Math.min(...bgs.map((bg) => ratio(fg.a < 1 ? over(fg, bg) : fg, bg))); const bg = bgs[0];
    if (k < 7) low.push({ t: t.slice(0, 40), kind, ratio: Math.round(k * 100) / 100, fg: cs.color, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`, stops: bgs.length, cls: String(el.className).split(' ')[0] }); }
  return { gray, byTok, skipped, low: low.slice(0, 12), lowCount: low.length };
};
const TOKENS = () => { const v = (el, k) => getComputedStyle(el).getPropertyValue(k).trim(); const r = document.documentElement; const gk = document.querySelector('[data-guests-kit]');
  const cta = document.querySelector('.cta, [data-shell-cta] button, .primary'); const chips = [...document.querySelectorAll('.chip, [data-status], .status-chip, .pill')].slice(0, 6).map((c) => ({ t: (c.innerText || '').trim().slice(0, 20), color: getComputedStyle(c).color, bg: getComputedStyle(c).backgroundColor }));
  return { muted: v(r, '--muted'), inkSoft: v(r, '--ink-soft'), ink: v(r, '--ink'), steel: v(r, '--steel'), ink2Guests: gk ? v(gk, '--ink-2') : null, ctaBg: cta ? getComputedStyle(cta).backgroundImage + ' | ' + getComputedStyle(cta).backgroundColor : null, chips }; };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true }); const tokens = {};
  for (const theme of ['light', 'dark']) for (const [w, h] of [[390, 844], [1194, 834]]) {
    const at = `${theme} @${w}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${at} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript(([e, th]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [EV, theme]);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const sweeps = {};
    sweeps.next = await p.evaluate(SWEEP, null); await p.screenshot({ path: `${OUT}/${theme}-next-${w}.jpg`, type: 'jpeg', quality: 70 });
    const tabP = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
    if (await tabP.isVisible().catch(() => false)) { await tabP.click(); await p.waitForTimeout(800); sweeps.plan = await p.evaluate(SWEEP, null); await p.screenshot({ path: `${OUT}/${theme}-plan-${w}.jpg`, type: 'jpeg', quality: 70 });
      await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 8000 }).catch(() => {}); }
    else await p.locator('[data-shell-side] [data-side-section="guests"]').first().click({ timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(1200); sweeps.guests = await p.evaluate(SWEEP, '[data-guests-kit]'); await p.screenshot({ path: `${OUT}/${theme}-guests-${w}.jpg`, type: 'jpeg', quality: 70 });
    tokens[at] = await p.evaluate(TOKENS);
    const lowAll = Object.values(sweeps).reduce((t, s) => t + (s.lowCount || 0), 0); const grayAll = Object.values(sweeps).reduce((t, s) => t + (s.gray || 0), 0);
    rec(`C gray text ≥7:1 ${at}`, lowAll === 0 && grayAll > 0 && !sweeps.guests.missing, { grayNodes: grayAll, below7: lowAll, sweeps: Object.fromEntries(Object.entries(sweeps).map(([k, s]) => [k, { gray: s.gray, byTok: s.byTok, skipped: s.skipped, lowCount: s.lowCount, low: s.low, missing: s.missing }])) });
    await ctx.close();
  }
  const T = tokens; const want = { light: ['#4C463E', '#2F4251'], dark: ['#BDBFC2', '#BBCCDD'] };
  const ok = ['light', 'dark'].every((th) => [390, 1194].every((w) => { const t = T[`${th} @${w}`]; return t && t.muted.toUpperCase() === want[th][0] && t.inkSoft.toUpperCase() === want[th][1]; }));
  rec('T tokens (--muted, --ink-soft) as specified', ok, { tokens: T });
  fs.writeFileSync(`${OUT}/tokens.json`, JSON.stringify(T, null, 1));
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
