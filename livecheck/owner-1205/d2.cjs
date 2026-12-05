// D2: Calendar → Month. Measure the month grid's bottom vs the viewport (and the sheet's scroll box), and day-label truncation.
const { open, section, state, build } = require('./lib.cjs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const { b, p } = await open({ theme, w, h }); await section(p, 'calendar');
  await p.locator('[data-calendar] .cal-toggle button', { hasText: 'Month' }).click(); await p.waitForTimeout(800); for (let i = 0; i < +(process.argv[4] || 0); i++) { await p.locator('[data-calendar] button', { hasText: '›' }).first().click(); await p.waitForTimeout(500); }
  const m = await p.evaluate(() => { const cal = document.querySelector('[data-calendar]');
    const grid = cal.querySelector('[data-cal-month], .cal-month, [class*="month"]'); const g = grid || cal;
    const r = g.getBoundingClientRect(); const cells = [...g.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.innerText && e.innerText.trim());
    const trunc = cells.filter((e) => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth).map((e) => ({ t: e.innerText.trim().slice(0, 30), sw: e.scrollWidth, cw: e.clientWidth }));
    let sc = g; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    const sr = sc && sc !== document.body ? sc.getBoundingClientRect() : null;
    const heads = [...g.querySelectorAll('*')].filter((e) => /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat|S|M|T|W|F)\w*$/.test((e.innerText || '').trim()) && e.children.length === 0).map((e) => e.innerText.trim());
    return { gridSel: grid ? (grid.className || grid.tagName) : 'none', gridTop: Math.round(r.top), gridBottom: Math.round(r.bottom), vh: innerHeight, scroller: sr && { top: Math.round(sr.top), bottom: Math.round(sr.bottom), scrollH: sc.scrollHeight, clientH: sc.clientHeight }, heads: heads.slice(0, 7), truncated: trunc.slice(0, 12), html: g.outerHTML.slice(0, 600) }; });
  await p.screenshot({ path: `D2-${theme}-${w}` + (process.argv[4] ? `-next${process.argv[4]}` : "") + `.png`, clip: { x: 0, y: 0, width: w, height: h } });
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, ...m, errs: state.errs, sends: state.sends }));
  await b.close(); })();
