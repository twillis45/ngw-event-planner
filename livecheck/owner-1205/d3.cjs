// D3: Watch Party 2 days out; checklist drafted (seeded); every other step in "The last week" done, the oven step retired.
// Open the phase → the Prep step's sheet → "Check it off" → does the sheet close/clear/move on?
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d3-seeded.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'tasks');
  await p.locator('[data-parts-kit] button:visible', { hasText: 'The last week' }).first().click(); await p.waitForTimeout(1000);
  const sheetText = () => p.evaluate(() => { const s = [...document.querySelectorAll('.sheet, [role=dialog]')].filter((x) => x.offsetParent !== null || getComputedStyle(x).position === 'fixed').pop(); return s ? s.innerText.replace(/\n+/g, ' | ') : 'NO SHEET'; });
  const before = await sheetText();
  const chk = p.getByRole('button', { name: /Check it off/i }).first(); const hasChk = await chk.isVisible().catch(() => false);
  if (hasChk) { await chk.click(); await p.waitForTimeout(1500); }
  const after = await sheetText(); const open1 = after !== 'NO SHEET';
  await p.screenshot({ path: `D3-${theme}-${w}.png`, clip: { x: w < 600 ? 0 : 260, y: 0, width: w < 600 ? w : w - 260, height: h } });
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].timeline.filter((t) => /t_prep|t_cm_oven/.test(t.id)).map((t) => [t.id.split('-').pop(), !!t.done, !!t.retired]));
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, before, hasChk, after, sheetStillOpen: open1, steps: st, errs: state.errs, sends: state.sends }));
  await b.close(); })();
