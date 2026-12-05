// D6: Is there a way to say seating isn't needed (open seating)? Who sits where: list its ⋯ menu and every control;
// then the same plan with service style Buffet (the one setting the code treats as "no tables"): does Space still carry a Tables step?
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834; const out = {};
  for (const style of ['Sit-down — everyone at the table', 'Buffet']) {
    const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d4.json', 'utf8')); ev.foodChoices.service_style = style;
    const { b, p } = await open({ ev, theme, w, h }); await section(p, 'seating');
    const k = p.locator('[data-parts-kit="seating"]'); const r = {};
    r.page = (await k.innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 500);
    await k.locator('.pageacts button, button.ic').first().click().catch(() => {}); await p.waitForTimeout(900);
    r.moreMenu = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet, [role=dialog], [data-more]')].pop(); return s ? s.innerText.replace(/\n+/g, ' | ').slice(0, 700) : 'none'; });
    if (style === 'Sit-down — everyone at the table') await p.screenshot({ path: `D6-${theme}-${w}.png`, clip: { x: w < 600 ? 0 : 260, y: 0, width: w < 600 ? w : w - 260, height: h } });
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); await section(p, 'space');
    r.spaceTables = (await p.locator('[data-parts-kit="space"] [data-row="tables"]').innerText().catch(() => 'no Tables row')).replace(/\s+/g, ' ');
    r.spaceFold = (await p.locator('[data-parts-kit="space"] [data-path-fold] button').innerText().catch(() => '')).replace(/\s+/g, ' ');
    out[style] = r; await b.close(); }
  console.log(JSON.stringify({ theme, w, out, errs: state.errs, sends: state.sends }, null, 1)); })();
