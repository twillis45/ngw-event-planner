// D4b: the only table controls on Who sits where are − / +. Does a +1 then −1 (back to the estimate) turn Space's Tables step done?
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d4.json', 'utf8')); const { b, p } = await open({ ev }); await section(p, 'seating');
  const k = p.locator('[data-parts-kit="seating"]'); await k.locator('button:visible').filter({ hasText: /^\+$/ }).first().click(); await p.waitForTimeout(600); await k.locator('button:visible').filter({ hasText: /^−$/ }).first().click(); await p.waitForTimeout(800);
  const st = await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]; return { tables: e.tables, src: e.tableCountSource }; });
  await section(p, 'space'); const row = (await p.locator('[data-parts-kit="space"] [data-row="tables"]').innerText()).replace(/\s+/g, ' ');
  const fold = (await p.locator('[data-parts-kit="space"] [data-path-fold] button').innerText()).replace(/\s+/g, ' ');
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), stored: st, row, fold, errs: state.errs, sends: state.sends })); await b.close(); })();
