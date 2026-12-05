// D10: Food — Game Night with every call made; open the list and tap each section's own "Check off all N" (local plan only),
// then read Food's Start to finish "Bought" step: value, state class, mark.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d10.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'food');
  await p.locator('[data-parts-kit="food"] [data-part-action]').click(); await p.waitForTimeout(1500);
  const taps = [];
  const hdrs = () => p.locator('.sheet [role=button]:visible, .sheet button:visible').filter({ hasText: /\d+ of \d+ bought/ });
  for (let i = 0; i < 10; i++) {
    let btn = p.locator('.sheet button:visible', { hasText: /^Check off all \d+/ }).first();
    if (!(await btn.count())) { const all = await hdrs().evaluateAll((els) => els.map((e) => { const m = e.innerText.match(/(\d+) of (\d+) bought/); return m && m[1] !== m[2]; }));
      const k = all.indexOf(true); if (k < 0) break; await hdrs().nth(k).click(); await p.waitForTimeout(700); btn = p.locator('.sheet button:visible', { hasText: /^Check off all \d+/ }).first(); if (!(await btn.count())) break; }
    taps.push(await btn.innerText()); await btn.click(); await p.waitForTimeout(700); }
  taps.push('after: ' + (await p.locator('.sheet [role=button]:visible, .sheet button:visible').filter({ hasText: /\d+ of \d+ bought/ }).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 40)))).join(' / '));
  await p.locator('.sheet .sheet-done:visible').last().click().catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(800);
  if (!(await p.locator('[data-parts-kit="food"]').count())) await section(p, 'food');
  const kit = p.locator('[data-parts-kit="food"]'); const fold = kit.locator('[data-path-fold] button');
  const foldText = (await fold.innerText().catch(() => '')).replace(/\s+/g, ' ');
  if (await fold.count()) { await fold.click(); await p.waitForTimeout(500); }
  const steps = await kit.locator('[data-path] > *').evaluateAll((els) => els.map((el) => { const m = el.querySelector('.mark'); return { t: el.innerText.replace(/\s+/g, ' '), cls: el.className, state: el.getAttribute('data-state'), mark: m && m.className, markText: m && m.innerText, markBg: m && getComputedStyle(m).backgroundColor, markColor: m && getComputedStyle(m).color }; }));
  await kit.locator('[data-path] > *').last().scrollIntoViewIfNeeded().catch(() => {});
  const pb = await kit.locator('[data-path]').boundingBox(); if (pb) await p.screenshot({ path: `D10-${theme}-${w}.png`, clip: { x: Math.max(0, pb.x - 10), y: Math.max(0, pb.y - 10), width: Math.min(pb.width + 20, w - pb.x + 10), height: Math.min(h - Math.max(0, pb.y - 10), pb.height + 20) } });
  if (process.argv[4]) fs.writeFileSync(process.argv[4], await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0], null, 1)));
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, taps, foldText, steps, errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();
