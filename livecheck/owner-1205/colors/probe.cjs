// Accent color probe (read-only). node colors/probe.cjs light|dark  -> colors/raw-<theme>.json + shots
const { open, section, state, build } = require('../lib.cjs'); const fs = require('fs');
const theme = process.argv[2] || 'light'; const D = __dirname;
const ev = JSON.parse(fs.readFileSync(D + '/plan-colors.json', 'utf8'));
const TOKENS = ['--ok','--on-ok','--ok-tint','--warn','--warn-tint','--honey','--on-honey','--danger','--danger-text','--danger-tint','--steel','--steel-dark','--steel-soft','--steel-muted','--steel-tint','--progress','--progress-tint','--seg-done','--seg-open','--seg-track','--cta-grad','--on-steel','--carbon-steel-soft','--count-badge','--bg','--bg-band','--card','--ink','--muted','--sel-bg','--sel-line'];
const SCREENS = (process.argv[3] || 'home,guests,vendors,budget,tasks,food,venue').split(',');
(async () => {
  const { b, p } = await open({ w: 1194, h: 834, theme, ev });
  const out = { theme, build: await build(p), url: p.url(), tokens: {}, screens: {} };
  out.tokens = await p.evaluate((T) => { const cs = getComputedStyle(document.documentElement); const o = {}; for (const t of T) o[t] = cs.getPropertyValue(t).trim(); o.__dataTheme = document.documentElement.getAttribute('data-theme'); return o; }, TOKENS);
  for (const s of SCREENS) {
    if (s !== 'home') { try { await section(p, s); } catch (e) { out.screens[s] = { err: String(e).slice(0, 120) }; continue; } }
    await p.screenshot({ path: `${D}/shot-${theme}-${s}.png` });
    out.screens[s] = await p.evaluate((T) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
      const rgba = (str) => { if (!str || str === 'none') return null; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = str; const a = cx.fillStyle; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; // premultiplied readback loses precision at low alpha; parse rgba() text when possible
        const m = /rgba?\(([^)]+)\)/.exec(a); if (m) { const v = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
        if (/^#/.test(a)) { const h = a.slice(1); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1]; }
        return [d[0], d[1], d[2], d[3] / 255]; };
      const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
      const ground = (el) => { const stack = []; let n = el; let img = null; while (n && n.nodeType === 1) { const c = getComputedStyle(n); const bg = rgba(c.backgroundColor); if (c.backgroundImage && c.backgroundImage !== 'none' && !img) img = { sel: n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.') : ''), v: c.backgroundImage.slice(0, 160) }; if (bg && bg[3] > 0) { stack.push(bg); if (bg[3] >= 0.999) break; } n = n.parentElement; }
        let g = [255, 255, 255, 1]; if (!stack.length || stack[stack.length - 1][3] < 0.999) { const r = rgba(getComputedStyle(document.body).backgroundColor); g = r && r[3] > 0.99 ? r : g; }
        for (let i = stack.length - 1; i >= 0; i--) g = over(stack[i], g); return { g, img }; };
      const cs0 = getComputedStyle(document.documentElement); const tv = {}; for (const t of T) { const v = cs0.getPropertyValue(t).trim(); const r = /gradient/.test(v) ? null : rgba(v); if (r) tv[t] = r; }
      const eq = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1.5 && Math.abs(a[1] - b[1]) < 1.5 && Math.abs(a[2] - b[2]) < 1.5 && Math.abs(a[3] - b[3]) < 0.02;
      const sel = (el) => { const parts = []; let n = el; for (let i = 0; i < 3 && n && n.nodeType === 1; i++) { let s = n.tagName.toLowerCase(); if (typeof n.className === 'string' && n.className.trim()) s += '.' + n.className.trim().split(/\s+/).slice(0, 3).join('.'); const da = [...n.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-theme'); if (da) s += `[${da.name}${da.value && da.value.length < 20 ? '="' + da.value + '"' : ''}]`; parts.unshift(s); n = n.parentElement; } return parts.join(' > '); };
      const hits = [];
      const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return null; const c = getComputedStyle(el); if (c.visibility === 'hidden' || +c.opacity < 0.05) return null; return r; };
      for (const el of document.querySelectorAll('body *')) {
        const r = vis(el); if (!r) continue; const c = getComputedStyle(el);
        const ownText = [...el.childNodes].filter((x) => x.nodeType === 3).map((x) => x.nodeValue).join('').replace(/\s+/g, ' ').trim();
        const text = (ownText || (el.innerText || '').replace(/\s+/g, ' ').trim()).slice(0, 50);
        const col = rgba(c.color), bg = rgba(c.backgroundColor), bc = c.borderTopWidth !== '0px' ? rgba(c.borderTopColor) : null;
        const props = [];
        if (ownText) props.push(['color', col]);
        if (bg && bg[3] > 0) props.push(['background', bg]);
        if (bc && bc[3] > 0) props.push(['border', bc]);
        if (/gradient/.test(c.backgroundImage)) props.push(['bgimage', null]);
        for (const [k, v] of props) {
          let tok = null; if (v) for (const t in tv) if (eq(v, tv[t])) { tok = t; break; }
          const interesting = tok || k === 'bgimage' || el.matches('a, .cta, .cta *, [class*="seg"], .tag, [class*="chip"], [class*="pill"], [class*="badge"], .yp-st, .now-label');
          if (!interesting) continue;
          let gr; if (k === 'color') gr = ground(el); else { const pe = el.parentElement; gr = pe ? ground(pe) : { g: [255, 255, 255, 1] }; if (k === 'bgimage') gr = ground(el); }
          hits.push({ sel: sel(el), cls: typeof el.className === 'string' ? el.className : '', tag: el.tagName.toLowerCase(), text, prop: k, val: v, raw: k === 'bgimage' ? c.backgroundImage.slice(0, 200) : (k === 'color' ? c.color : k === 'background' ? c.backgroundColor : c.borderTopColor), tok, ground: gr.g, groundImg: gr.img, color: col, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], fontSize: c.fontSize, fontWeight: c.fontWeight });
        }
      }
      return { hits, tv };
    }, TOKENS);
  }
  out.safety = { sends: state.sends, writes: state.writes, errs: state.errs.slice(0, 5) };
  fs.writeFileSync(`${D}/raw-${theme}.json`, JSON.stringify(out, null, 1));
  console.log(theme, out.build, 'screens', Object.keys(out.screens).map((k) => k + ':' + (out.screens[k].hits ? out.screens[k].hits.length : out.screens[k].err)).join(' '), 'sends', state.sends, JSON.stringify(state.writes));
  await b.close();
})();
