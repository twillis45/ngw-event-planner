const { open, section, state } = require('./lib.cjs'); const fs = require('fs');
(async () => { const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d10.json', 'utf8')); const { b, p } = await open({ ev }); await section(p, 'food');
  await p.locator('[data-parts-kit="food"] [data-part-action]').click(); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].filter((x) => x.getBoundingClientRect().height > 0).pop() || document.body;
    const attrs = new Set(); s.querySelectorAll('*').forEach((e) => [...e.attributes].forEach((a) => { if (a.name.startsWith('data-')) attrs.add(a.name); }));
    const keyed = [...s.querySelectorAll('[data-item],[data-key],[data-got],[data-food-item],[data-line]')].map((e) => [...e.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + '=' + a.value).join(' ') + ' | ' + e.innerText.replace(/\s+/g, ' ').slice(0, 50));
    const checks = [...s.querySelectorAll('input[type=checkbox], [role=checkbox], button[aria-pressed]')].map((e) => (e.getAttribute('aria-label') || e.innerText || '').slice(0, 60) + ' checked=' + (e.checked ?? e.getAttribute('aria-checked') ?? e.getAttribute('aria-pressed')));
    return { attrs: [...attrs], keyed: keyed.slice(0, 40), checks: checks.slice(0, 50), text: s.innerText.slice(0, 1500) }; });
  console.log(JSON.stringify(r, null, 1)); await b.close(); })();
