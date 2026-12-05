const { open, section } = require('./lib.cjs'); const fs = require('fs');
(async () => { const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d10.json', 'utf8')); const { b, p } = await open({ ev }); await section(p, 'food');
  await p.locator('[data-parts-kit="food"] [data-part-action]').click(); await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => [...document.querySelectorAll('[data-food-section]')].map((e) => e.outerHTML.replace(/<svg.*?<\/svg>/g, '').slice(0, 400) + '\n  TEXT: ' + e.innerText.replace(/\s+/g, ' ').slice(0, 100)).join('\n\n')));
  await b.close(); })();
