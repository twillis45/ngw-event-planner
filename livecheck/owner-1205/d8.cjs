// D8: What to bring → the chairs item. Open it (the page's own row tap) and list every control on that item: is there a skip / "not needed"?
const { open, section, state, build } = require('./lib.cjs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const { b, p } = await open({ theme, w, h }); await section(p, 'space');
  const row = p.locator('[data-parts-kit="space"] [data-row="bring-chairs"]'); const rowText = (await row.innerText()).replace(/\s+/g, ' '); await row.click(); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet[role=dialog], .sheet')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (!s) return { none: true };
    const t = s.innerText; const i = t.search(/chairs/i);
    const ctr = [...s.querySelectorAll('button, input, select, [role=button], a')].map((e) => (e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    return { title: (s.querySelector('.sheet-head') || {}).innerText, around: t.slice(Math.max(0, i - 80), i + 500).replace(/\n+/g, ' | '), controls: ctr.slice(0, 60), skipLike: ctr.filter((c) => /skip|not need|don.t need|remove|no longer|×/i.test(c)) }; });
  const it = p.locator('.sheet').last().getByText(/chairs/i).first(); await it.scrollIntoViewIfNeeded().catch(() => {}); const bx = await it.boundingBox().catch(() => null);
  const sb = await p.locator('.sheet').last().boundingBox();
  if (bx && sb) { const y0 = Math.max(0, bx.y - 60); await p.screenshot({ path: `D8-${theme}-${w}.png`, clip: { x: sb.x, y: y0, width: sb.width, height: Math.min(h - y0, 300) } }); }
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, rowText, ...r, errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();
