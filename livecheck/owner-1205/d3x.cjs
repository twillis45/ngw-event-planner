// D3 explore: Watch Party 2 days out, draft the checklist (local only), open the "Prep what can be made ahead" step.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d3.json', 'utf8')); const { b, p } = await open({ ev }); await section(p, 'tasks');
  await p.getByRole('button', { name: /Draft my checklist/i }).first().click(); await p.waitForTimeout(1500);
  const t = await p.evaluate(() => document.querySelector('[data-parts-kit], main').innerText); console.log(t.slice(0, 2500));
  await p.locator('[data-parts-kit] button:visible', { hasText: 'The last week' }).first().click(); await p.waitForTimeout(1000); console.log((await p.evaluate(() => document.querySelector('[data-parts-kit], main').innerText)).slice(0, 2000)); const row = p.getByText(/Prep what can be made ahead/i).first(); console.log('prep rows', await p.getByText(/Prep what can be made ahead/i).count());
  await row.click().catch((e) => console.log('click err', e.message.slice(0, 100))); await p.waitForTimeout(1200);
  const sh = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet, [role=dialog]')].pop(); return s ? s.innerText : 'NO SHEET'; }); console.log('---SHEET---\n' + sh.slice(0, 2500));
  fs.writeFileSync('plans/d3-after-draft.json', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0], null, 1)));
  console.log('ERRS', state.errs, 'SENDS', state.sends); await b.close(); })();
