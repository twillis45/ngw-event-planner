// dump DOM structure of sections of interest (1194 dark) for selector discovery
const { open, section, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const { b, p } = await open(); console.log('build', await build(p));
  for (const k of (process.argv[2] || 'decisions,space,seating,calendar,tasks,food').split(',')) { await section(p, k);
    const html = await p.evaluate(() => { const m = document.querySelector('[data-parts-kit]:not([data-under]), [data-guests-kit], .sheet[role=dialog], main') || document.body;
      const out = []; const walk = (el, d) => { if (d > 9) return; const a = [...el.attributes].filter((x) => x.name.startsWith('data-') || x.name === 'class' || x.name === 'aria-label').map((x) => x.name + '=' + x.value.slice(0, 30)).join(' ');
        const t = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue.trim()).join(' ').slice(0, 60); if (a || t) out.push(' '.repeat(d) + el.tagName.toLowerCase() + ' ' + a + (t ? ' | ' + t : '')); for (const c of el.children) walk(c, d + 1); }; walk(m, 0); return out.join('\n'); });
    fs.writeFileSync(`explore/${k}.dom.txt`, html); }
  await b.close(); })();
