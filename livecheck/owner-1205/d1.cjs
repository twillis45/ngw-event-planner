// D1: Calls to make — settle every call (tap the lit action each time), then read the hero and "Start to finish".
const { open, section, state, build } = require('./lib.cjs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const { b, p } = await open({ theme, w, h: w < 600 ? 844 : 834 }); await section(p, 'decisions');
  const log = [];
  for (let i = 0; i < 14; i++) { const act = p.locator('[data-parts-kit="calls"] [data-part-action]').first(); if (!(await act.isVisible().catch(() => false))) break;
    const t = (await act.innerText()).trim(); log.push(t); await act.click().catch(() => {}); await p.waitForTimeout(900);
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300); if ((await p.locator('[data-parts-kit="calls"]').count()) === 0) await section(p, 'decisions'); }
  const hero = await p.locator('[data-parts-kit="calls"] [data-part-hero]').innerText().catch(() => null);
  const row = p.locator('[data-parts-kit="calls"] [data-path-fold] button').first(); await row.scrollIntoViewIfNeeded().catch(() => {});
  const r = await row.evaluate((el) => { const v = el.querySelector('.val'); const cs = getComputedStyle(v || el); const ck = el.querySelector('.ck, .check, [data-done], svg:not(.gk-chev)');
    return { text: el.innerText.replace(/\s+/g, ' ').trim(), cls: el.className, valColor: cs.color, nmColor: getComputedStyle(el.querySelector('.nm')).color, hasCheck: !!ck, html: el.innerHTML.slice(0, 300) }; }).catch((e) => ({ err: e.message.slice(0, 100) }));
  const box = await row.boundingBox().catch(() => null);
  if (box) await p.screenshot({ path: `d1-${theme}-${w}.png`, clip: { x: Math.max(0, box.x - 20), y: Math.max(0, box.y - 140), width: Math.min(w - Math.max(0, box.x - 20), box.width + 40), height: box.height + 160 } });
  // a done row elsewhere for comparison: first row with ✓ or done class in any part kit
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), actions: log, hero: hero && hero.replace(/\s+/g, ' '), startToFinish: r, errs: state.errs, sends: state.sends }));
  await b.close(); })();
