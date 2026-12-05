const { open, section, state } = require('./lib.cjs'); const fs = require('fs');
(async () => { const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d3-after-draft.json', 'utf8')); const { b, p } = await open({ ev }); await section(p, 'tasks');
  await p.locator('[data-parts-kit] button:visible', { hasText: 'The last week' }).first().click(); await p.waitForTimeout(1000);
  const html = await p.evaluate(() => { const out = []; const walk = (el, d) => { if (d > 14) return; const a = [...el.attributes].filter((x) => x.name.startsWith('data-') || x.name === 'class' || x.name === 'role').map((x) => x.name + '=' + x.value.slice(0, 30)).join(' ');
    const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).join(' ').slice(0, 60); if (el.offsetParent !== null || el === document.body) out.push(' '.repeat(d) + el.tagName.toLowerCase() + ' ' + a + (t ? ' | ' + t : '')); for (const c of el.children) walk(c, d + 1); }; walk(document.querySelector('[data-parts-kit]') || document.body, 0); return out.join('\n'); });
  console.log(html.slice(0, 6000)); await b.close(); })();
