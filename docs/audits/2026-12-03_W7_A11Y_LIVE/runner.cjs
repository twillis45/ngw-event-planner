// W7 live a11y audit runner. Read-only: every non-GET request is aborted.
// usage: node audit.cjs <shell: def|new> <theme: light|dark> <width: 390|1440> <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const BASE = 'https://events.noguessworksystems.com/hostv2/';
const [shell, theme, widthS, OUT] = process.argv.slice(2);
const W = Number(widthS);
const VP = W === 390 ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const Q = shell === 'new' ? 'parts=new&shell=new' : '';
const url = (extra) => BASE + '?' + [Q, extra].filter(Boolean).join('&');
const TAG = `${shell}_${theme}_${W}`;
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });

const PARTS = ['Venue', 'Food, drinks & supplies', 'Your money', 'People you’re hiring', 'Your checklist', 'Calls to make', 'What could go wrong'];

const lum = ([r, g, b]) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };

const blocked = [];
const results = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function settle(page, ms = 1200) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await sleep(ms);
}

async function landed(page) {
  return page.evaluate(() => {
    const visH = (sel) => [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; });
    const h = document.querySelector('#sheet-title') || visH('[role=dialog] h1,[role=dialog] h2,[role=dialog] h3') || visH('h1,h2');
    return {
      heading: h ? (h.innerText || '').trim().slice(0, 80) : null,
      theme: document.documentElement.getAttribute('data-theme'),
      sheets: document.querySelectorAll('.sheet,[role=dialog]').length,
    };
  });
}

async function runAxe(page, include) {
  await page.evaluate(AXE);
  return page.evaluate(async (inc) => {
    const ctx = inc ? { include: [inc] } : document;
    const r = await window.axe.run(ctx, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      resultTypes: ['violations'],
    });
    return {
      incomplete: r.incomplete.length,
      violations: r.violations.map((v) => ({
        id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, tags: v.tags,
        nodes: v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html.slice(0, 220), summary: (n.failureSummary || '').slice(0, 400) })),
      })),
    };
  }, include || null);
}

async function tapTargets(page) {
  return page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (r.width <= 0 || r.height <= 0 || cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) <= 0.05) return false;
      if (el.closest('[aria-hidden=true],[inert]')) return false;
      return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    };
    const els = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio]')].filter(vis);
    const small = [];
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 44 || r.height < 44) {
        // inline link inside a sentence is a WCAG 2.5.8 exception; flag it separately
        const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
        small.push({ tag: el.tagName.toLowerCase(), name: ((el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || '') + '').trim().replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), inline, cls: (el.className || '').toString().slice(0, 40) });
      }
    }
    return { total: els.length, small };
  });
}

async function hScroll(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    window.scrollTo(5000, window.scrollY);
    const sx = window.scrollX;
    window.scrollTo(0, window.scrollY);
    // widest visible element overflowing the viewport (not inside a horizontal scroller)
    let over = null;
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > innerWidth + 1) {
        let p = el.parentElement, clipped = false;
        while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'hidden' || o === 'auto' || o === 'scroll' || o === 'clip') { clipped = true; break; } p = p.parentElement; }
        if (!clipped && (!over || r.right > over.right)) over = { sel: el.tagName.toLowerCase() + '.' + (el.className || '').toString().split(' ')[0], right: Math.round(r.right) };
      }
    }
    return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, scrollX: sx, overflowEl: over };
  });
}

// Pixel contrast on small text: screenshot each element with its text, then
// with only its own text made transparent; the changed pixels are the glyphs.
// Text color = the changed pixel with the greatest contrast against the same
// pixel without text (the glyph core); the ratio is measured, not computed from CSS.
async function pixelContrast(page, maxEls = 30) {
  const cands = await page.evaluate((max) => {
    const out = [];
    const vis = (el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.05
        && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !el.closest('[aria-hidden=true]');
    };
    let i = 0;
    const all = [...document.querySelectorAll('body *')];
    for (const el of all) {
      if (!vis(el)) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!own) continue;
      const cs = getComputedStyle(el);
      const px = parseFloat(cs.fontSize);
      if (px > 14) continue;
      // skip elements whose opacity chain fades them (animating in) — measured anyway, flagged
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + Math.min(r.width / 2, 20), r.top + r.height / 2);
      const occluded = !(top && (top === el || el.contains(top) || top.contains(el)));
      if (el.closest('[data-w7px]')) continue;
      el.setAttribute('data-w7px', String(i));
      const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const p = m[1].split(',').map(parseFloat); return { rgb: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; };
      let n = el, bgc = null; while (n && n !== document.documentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0.9) { bgc = c.rgb; break; } n = n.parentElement; }
      const L = (v) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; return 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]); };
      const fgc = parse(cs.color); let cssRatio = null;
      if (fgc && bgc) { const a = L(fgc.rgb), b = L(bgc); cssRatio = Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100; }
      let op = 1; n = el; while (n) { op *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
      out.push({ i, text: el.innerText.trim().replace(/\s+/g, ' ').slice(0, 50), px: Math.round(px * 10) / 10, weight: cs.fontWeight, x: r.left, y: r.top, w: r.width, h: r.height, footer: !!el.closest('footer,[class*=foot],[class*=fine],.grounding'), chip: /chip|pill|tag|badge/i.test((el.className || '') + ' ' + ((el.parentElement && el.parentElement.className) || '')), occluded, cssRatio, cssColor: cs.color, effOpacity: Math.round(op * 100) / 100 });
      i += 1;
      if (out.length >= max) break;
    }
    return out;
  }, maxEls);
  const res = [];
  for (const c of cands) {
    const clip = { x: Math.max(0, Math.floor(c.x)), y: Math.max(0, Math.floor(c.y)), width: Math.max(1, Math.ceil(c.w)), height: Math.max(1, Math.ceil(c.h)) };
    try {
      const a = PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' }));
      await page.evaluate((i) => { const el = document.querySelector(`[data-w7px="${i}"]`); if (el) { el.dataset.w7c = el.style.cssText; el.style.setProperty('transition', 'none', 'important'); el.style.setProperty('color', 'transparent', 'important'); el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); el.style.setProperty('text-shadow', 'none', 'important'); el.style.setProperty('text-decoration-color', 'transparent', 'important'); } }, c.i);
      const b = PNG.sync.read(await page.screenshot({ clip, animations: 'disabled' }));
      await page.evaluate((i) => { const el = document.querySelector(`[data-w7px="${i}"]`); if (el) { el.style.cssText = el.dataset.w7c || ''; delete el.dataset.w7c; } }, c.i);
      if (a.width !== b.width || a.height !== b.height) continue;
      let best = 1, changed = 0, fg = null, bg = null;
      const ratios = [];
      for (let k = 0; k < a.data.length; k += 4) {
        const p = [a.data[k], a.data[k + 1], a.data[k + 2]];
        const q = [b.data[k], b.data[k + 1], b.data[k + 2]];
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 6) continue;
        changed += 1;
        const cr = ratio(p, q);
        ratios.push(cr);
        if (cr > best) { best = cr; fg = p; bg = q; }
      }
      if (changed < 8) continue; // nothing measurable drawn
      // glyph-core ratio: 95th percentile of changed pixels guards against a single stray pixel
      ratios.sort((x, y) => x - y);
      const p95 = ratios[Math.floor(ratios.length * 0.95)];
      const hex = (v) => v ? '#' + v.map((n) => n.toString(16).padStart(2, '0')).join('') : null;
      res.push({ ...c, ratio: Math.round(p95 * 100) / 100, max: Math.round(best * 100) / 100, fg: hex(fg), bg: hex(bg), changed });
    } catch (e) { /* element moved or clipped; skip */ }
  }
  await page.evaluate(() => document.querySelectorAll('[data-w7px]').forEach((e) => e.removeAttribute('data-w7px')));
  return res;
}

async function measure(page, surface, opts = {}) {
  await settle(page, opts.settle || 1400);
  const where = await landed(page);
  const shot = `${TAG}_${surface.replace(/[^a-z0-9]+/gi, '-')}.png`;
  await page.screenshot({ path: path.join(OUT, 'shots', shot) }).catch(() => {});
  let axe = null, taps = null, hs = null, px = null, err = null;
  try { axe = await runAxe(page, opts.include); } catch (e) { err = 'axe: ' + e.message; }
  try { taps = await tapTargets(page); } catch (e) { err = (err || '') + ' taps: ' + e.message; }
  try { hs = await hScroll(page); } catch (e) { err = (err || '') + ' hscroll: ' + e.message; }
  try {
    px = (await pixelContrast(page)).map((p) => ({ ...p, pass: 'top' }));
    const scrolled = await page.evaluate(() => {
      let k = 0;
      for (const el of document.querySelectorAll('*')) { const cs = getComputedStyle(el); if (el.scrollHeight > el.clientHeight + 40 && /(auto|scroll)/.test(cs.overflowY) && el.clientHeight > 200) { el.dataset.w7st = el.scrollTop; el.scrollTop = el.scrollHeight; k += 1; } }
      const y = window.scrollY; window.scrollTo(0, document.documentElement.scrollHeight); window.__w7y = y;
      return k || (document.documentElement.scrollHeight > innerHeight + 40);
    });
    if (scrolled) { await sleep(500); px = px.concat((await pixelContrast(page)).map((p) => ({ ...p, pass: 'bottom' }))); }
    await page.evaluate(() => { document.querySelectorAll('[data-w7st]').forEach((el) => { el.scrollTop = Number(el.dataset.w7st); delete el.dataset.w7st; }); window.scrollTo(0, window.__w7y || 0); });
  } catch (e) { err = (err || '') + ' px: ' + e.message; }
  const rec = { tag: TAG, shell, theme, width: W, surface, url: page.url(), where, opened: opts.opened !== false, note: opts.note || null, axe, taps, hscroll: hs, pixel: px, err, shot };
  results.push(rec);
  const c = {}; (axe ? axe.violations : []).forEach((v) => { c[v.impact] = (c[v.impact] || 0) + v.nodes.length; });
  console.log(TAG, surface, JSON.stringify(where), JSON.stringify(c), 'small-taps', taps && taps.small.length, 'hs', hs && hs.scrollX, 'px<4.5', px && px.filter((p) => p.ratio < 4.5 && !p.occluded).length, err || '');
  return rec;
}

async function openSection(page, name) {
  const rail = page.locator('.srail-row', { hasText: name });
  if (await rail.count()) {
    if (!(await rail.first().isVisible()) && await page.locator('[data-shell-menu]').isVisible().catch(() => false)) {
      await page.locator('[data-shell-menu]').click({ timeout: 6000 });
    }
    await rail.first().click({ timeout: 6000 });
    return;
  }
  if (await page.locator('[data-shell-tabs]').count()) {
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 6000 });
    await sleep(500);
    await page.locator('[data-your-plan] [data-yp-section]', { hasText: name }).first().click({ timeout: 6000 });
    return;
  }
  await page.getByRole('button', { name: 'All sections', exact: true }).first().click({ timeout: 6000 });
  await sleep(500);
  await page.locator('.sheet').last().getByText(name, { exact: false }).first().click({ timeout: 6000 });
}

// Focus walk: Tab through the first 30 stops; each stop's focus indicator is
// measured as the pixel change in its box between focused and the next Tab.
async function focusWalk(page) {
  await page.goto(url(), { waitUntil: 'networkidle' }); await settle(page, 1500);
  const stops = [];
  let prev = null;
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    await sleep(140);
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { body: true, docEndWrap: !!window.__w7last && (() => { const t = [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]')); return t.length && t[t.length - 1] === window.__w7last; })() };
      window.__w7last = el;
      if (!el.dataset.w7f) el.dataset.w7f = String(Math.random()).slice(2, 9);
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return { body: false, id: el.dataset.w7f, tag: el.tagName.toLowerCase(), name: ((el.getAttribute('aria-label') || el.innerText || el.value || '') + '').trim().replace(/\s+/g, ' ').slice(0, 40), x: r.left, y: r.top, w: r.width, h: r.height, visible: r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}` : null, boxShadow: cs.boxShadow !== 'none' ? cs.boxShadow.slice(0, 60) : null, fv: el.matches(':focus-visible') };
    });
    let shot = null;
    if (!info.body && info.visible) {
      const pad = 6;
      const clip = { x: Math.max(0, Math.floor(info.x - pad)), y: Math.max(0, Math.floor(info.y - pad)), width: Math.min(VP.width, Math.ceil(info.w + pad * 2)), height: Math.min(VP.height, Math.ceil(info.h + pad * 2)) };
      if (clip.x + clip.width > VP.width) clip.width = VP.width - clip.x;
      if (clip.y + clip.height > VP.height) clip.height = VP.height - clip.y;
      if (clip.width > 0 && clip.height > 0) shot = { clip, png: await page.screenshot({ clip, animations: 'disabled' }).catch(() => null) };
    }
    // compare previous stop: its box now (unfocused) vs. then (focused)
    if (prev && prev.shot && prev.shot.png) {
      const now = await page.evaluate((id) => { const el = document.querySelector(`[data-w7f="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left, y: r.top }; }, prev.info.id);
      if (now && Math.abs(now.x - prev.info.x) < 1 && Math.abs(now.y - prev.info.y) < 1) {
        const png2 = await page.screenshot({ clip: prev.shot.clip, animations: 'disabled' }).catch(() => null);
        if (png2) {
          const a = PNG.sync.read(prev.shot.png), b = PNG.sync.read(png2);
          let diff = 0, maxCr = 1;
          for (let k = 0; k < a.data.length; k += 4) {
            const p = [a.data[k], a.data[k + 1], a.data[k + 2]], q = [b.data[k], b.data[k + 1], b.data[k + 2]];
            if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 30) { diff += 1; const cr = ratio(p, q); if (cr > maxCr) maxCr = cr; }
          }
          prev.rec.pxChanged = diff; prev.rec.indicatorContrast = Math.round(maxCr * 100) / 100;
        }
      } else prev.rec.pxChanged = 'moved';
    }
    const rec = { i: i + 1, ...info };
    delete rec.x; delete rec.y;
    stops.push(rec);
    prev = { info, shot, rec };
  }
  return stops;
}

async function sheetFocus(page) {
  // open a sheet from the keyboard, close with Escape, record where focus lands
  const out = [];
  const candidates = ['Confirm the start time', 'All sections', 'Venue', 'Search', 'Your plan'];
  for (const name of candidates) {
    const btn = page.getByRole('button', { name: new RegExp('^' + name) }).locator('visible=true').first();
    if (!(await btn.count())) continue;
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(300);
    await btn.focus().catch(() => {});
    const before = await page.evaluate(() => (document.activeElement && ((document.activeElement.getAttribute('aria-label') || document.activeElement.innerText || '') + '').trim().replace(/\s+/g, ' ').slice(0, 40)));
    if (!before || !before.startsWith(name)) { out.push({ opener: name, skipped: 'could not focus opener (focused: ' + before + ')' }); continue; }
    await page.keyboard.press('Enter');
    await sleep(900);
    const inSheet = await page.evaluate(() => {
      const a = document.activeElement; const d = a && a.closest('.sheet,[role=dialog]');
      return { tag: a ? a.tagName.toLowerCase() : null, body: a === document.body, inDialog: !!d, dialogs: document.querySelectorAll('.sheet,[role=dialog]').length, title: (document.querySelector('#sheet-title') || {}).innerText || null };
    });
    await page.keyboard.press('Escape');
    await sleep(900);
    const after = await page.evaluate(() => { const a = document.activeElement; return { body: !a || a === document.body, tag: a ? a.tagName.toLowerCase() : null, name: a ? ((a.getAttribute('aria-label') || a.innerText || '') + '').trim().replace(/\s+/g, ' ').slice(0, 40) : null, dialogs: document.querySelectorAll('.sheet,[role=dialog]').length }; });
    out.push({ opener: name, focusedBefore: before, open: inSheet, afterClose: after });
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: VP, colorScheme: theme, bypassCSP: true });
  await ctx.route('**/*', (r) => {
    const m = r.request().method();
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') { blocked.push(`${m} ${r.request().url().split('?')[0]}`); return r.abort(); }
    return r.continue();
  });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  const meta = {};
  try {
    // 1 · first visit (welcome), then the sample board
    await page.goto(url('theme=' + theme), { waitUntil: 'networkidle' });
    meta.build = await page.evaluate(() => (document.querySelector('meta[name=ngw-build]') || {}).content || null);
    await measure(page, 'welcome (first visit)');
    await page.getByText('Explore a sample first').click({ timeout: 10000 });
    await measure(page, 'board (signed-out sample)', { settle: 2500 });

    // focus walk on the board, then sheet open/close
    meta.focus = await focusWalk(page);
    await page.goto(url(), { waitUntil: 'networkidle' }); await settle(page, 1500);
    meta.sheetFocus = await sheetFocus(page);

    // 2 · part pages
    for (const part of PARTS) {
      await page.goto(url(), { waitUntil: 'networkidle' }); await settle(page, 800);
      let opened = true, note = null;
      try { await openSection(page, part); } catch (e) { opened = false; note = 'door not reached: ' + e.message.split('\n')[0]; }
      await measure(page, 'part: ' + part, { opened, note });
    }
    // 3 · Guests kit
    await page.goto(url(), { waitUntil: 'networkidle' }); await settle(page, 800);
    {
      let opened = true, note = null;
      try { await openSection(page, 'Guests & invite'); } catch (e) { opened = false; note = 'door not reached: ' + e.message.split('\n')[0]; }
      await measure(page, 'Guests kit (Guests & invite)', { opened, note });
    }
    // 4 · Your invite (?open=invite deep link) and its in-app preview
    await page.goto(url('open=invite'), { waitUntil: 'networkidle' });
    await measure(page, 'Your invite (?open=invite)');
    {
      const full = page.locator('button:visible', { hasText: 'See the full invite' }).first();
      let opened = true, note = null;
      if (await full.count()) { await full.click().catch((e) => { opened = false; note = e.message.split('\n')[0]; }); } else { opened = false; note = '"See the full invite" not on screen'; }
      await measure(page, 'invite preview in app (See the full invite)', { opened, note });
    }
    // 5 · You & settings, sign-in block, What's New
    await page.goto(url('open=settings'), { waitUntil: 'networkidle' });
    const st = await measure(page, 'You & settings');
    meta.versionLine = await page.locator('button:visible', { hasText: 'Version' }).first().innerText().catch(() => null);
    {
      const ok = await page.evaluate(() => {
        const inp = document.querySelector('input[aria-label="Email for sign-in link"], input[placeholder="you@example.com"]');
        if (!inp) return false;
        let n = inp; for (let k = 0; k < 4 && n.parentElement; k += 1) n = n.parentElement;
        n.setAttribute('data-w7-signin', '1'); inp.scrollIntoView({ block: 'center' });
        return true;
      });
      await measure(page, 'sign-in (in You & settings)', { include: ok ? '[data-w7-signin]' : null, opened: ok, note: ok ? 'axe scoped to the sign-in block; nothing typed, nothing sent' : 'sign-in field not found' });
    }
    {
      const wn = page.locator('[data-whats-new]:visible').first();
      let opened = true, note = null;
      if (await wn.count()) {
        await wn.scrollIntoViewIfNeeded().catch(() => {});
        await wn.click().catch((e) => { opened = false; note = e.message.split('\n')[0]; });
        await sleep(500);
        const ok = await page.evaluate(() => { const l = document.querySelector('[data-whats-new-list]'); const t = document.querySelector('[data-whats-new]'); if (l) l.scrollIntoView({ block: 'start' }); return !!l && t && t.getAttribute('aria-expanded') === 'true'; });
        if (!ok) { opened = false; note = 'list did not render'; } else note = 'opens in place under the version line (aria-expanded=true); list scrolled into view';
      } else { opened = false; note = 'What’s new toggle not found'; }
      await measure(page, 'What’s New', { opened, note });
    }
    // 6 · the guest's RSVP page, error state (nonexistent code)
    await page.goto(BASE + '?rsvp=w7-nonexistent-0000', { waitUntil: 'networkidle' });
    await measure(page, 'RSVP ?rsvp=<nonexistent> (guest error state)', { settle: 3000 });
  } catch (e) {
    meta.fatal = e.message;
    console.error('FATAL', TAG, e.message);
  }
  meta.blocked = blocked;
  fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify({ tag: TAG, vp: VP, meta, results }, null, 1));
  await browser.close();
})();
