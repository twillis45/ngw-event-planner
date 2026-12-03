// Re-measure the RSVP footer contrast lows from the W7 dry run: report where the samples were taken and what is behind them.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = process.argv[2]; const HV2 = 'https://events.noguessworksystems.com/hostv2/';
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const EV = { id: 'E2E_TEST_w7', rsvpCode: 'e2etestw7code', name: 'E2E_TEST_ Birthday dinner', type: 'Dinner Party', createdAt: day(-6), date: day(30), startTime: '18:00', guests: [] };
(async () => { const b = await chromium.launch(); const out = [];
  for (const theme of ['light', 'dark']) for (const W of [390, 1440]) {
    const c = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 }, isMobile: W === 390, deviceScaleFactor: 1, bypassCSP: true, colorScheme: theme, reducedMotion: 'reduce' });
    await c.route('**/*', (rt) => ['GET', 'HEAD', 'OPTIONS'].includes(rt.request().method()) ? rt.continue() : rt.abort());
    await c.addInitScript(([e, th]) => { navigator.share = async () => {}; window.open = () => null; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-theme', th); }, [EV, theme]);
    const p = await c.newPage(); await p.goto(HV2 + '?noanalytics=1&rsvp=' + EV.rsvpCode, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const sels = ['.grounding > a[data-plan-yours="true"]', '.inv2-foot > p.grounding.policy-links'];
    for (const sel of sels) {
      const el = p.locator(sel).first(); if (!(await el.count())) { out.push({ theme, W, sel, missing: 1 }); continue; }
      await el.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
      const info = await el.evaluate((e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        const chain = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none') chain.push({ tag: n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : ''), bg: s.backgroundColor, img: s.backgroundImage.slice(0, 120) }); }
        const overlays = [...document.querySelectorAll('*')].filter((n) => { const s = getComputedStyle(n); if (!/fixed|sticky/.test(s.position)) return false; const r = n.getBoundingClientRect(); return r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right; }).map((n) => n.tagName.toLowerCase() + '.' + String(n.className).slice(0, 40));
        const pseudo = [...document.querySelectorAll('body, main, .inv2-foot, .inv2, html')].flatMap((n) => ['::before', '::after'].map((ps) => { const s = getComputedStyle(n, ps); return s.content !== 'none' && s.content !== 'normal' ? { n: n.tagName + (n.className ? '.' + n.className : ''), ps, pos: s.position, bg: s.backgroundColor, img: s.backgroundImage.slice(0, 100), op: s.opacity, pe: s.pointerEvents } : null; })).filter(Boolean);
        return { box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], fg: cs.color, chain, overlays, pseudo, scrollY: scrollY }; });
      await p.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}' });
      await p.waitForTimeout(150); const shot = await p.screenshot({ type: 'png' });
      const [x, y, w, h] = info.box; const pad = 24;
      await p.screenshot({ path: path.join(OUT, `${theme}-${W}-${sel.includes('plan') ? 'plan' : 'policy'}.png`), clip: { x: Math.max(0, x - pad), y: Math.max(0, y - pad), width: Math.min(w + 2 * pad, W - Math.max(0, x - pad)), height: h + 2 * pad } });
      info.samples = await p.evaluate(async ([b64, box]) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
        const [x, y, w, h] = box; const s = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { const px = Math.floor(x + (i + 0.5) * w / 7), py = Math.floor(y + (j + 0.5) * h / 5); const d = cx.getImageData(px, py, 1, 1).data; s.push([px, py, d[0], d[1], d[2]]); } return s; }, [shot.toString('base64'), info.box]);
      await p.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (s.textContent.startsWith('*{color:transparent')) s.remove(); }));
      out.push({ theme, W, sel, ...info });
    }
    await c.close(); }
  fs.writeFileSync(path.join(OUT, 'repro.json'), JSON.stringify(out, null, 1)); await b.close();
  for (const o of out) { if (o.missing) { console.log(o.theme, o.W, o.sel, 'missing'); continue; } const s = o.samples.map((v) => v.slice(2)); const uniq = [...new Set(s.map((v) => v.join(',')))];
    console.log(o.theme, o.W, o.sel, 'fg', o.fg, 'box', o.box.join(','), 'scrollY', o.scrollY, '\n  bg colors:', uniq.slice(0, 8).join(' | '), '\n  chain:', JSON.stringify(o.chain), '\n  overlays:', JSON.stringify(o.overlays), '\n  pseudo:', JSON.stringify(o.pseudo)); }
})();
