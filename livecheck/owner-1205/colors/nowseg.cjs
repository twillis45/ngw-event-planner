// Supplementary: the "now" segment only renders on tall (portrait) iPad / phone. Measure it at 834x1194. Read-only.
const { open, state } = require('../lib.cjs'); const fs = require('fs');
const theme = process.argv[2] || 'light'; const D = __dirname;
const ev = JSON.parse(fs.readFileSync(D + '/plan-colors.json', 'utf8'));
(async () => {
  const { b, p } = await open({ w: 834, h: 1194, theme, ev });
  const r = await p.evaluate(() => {
    const out = { landscapeNote: null, items: [] };
    const bgOf = (el) => { let n = el; while (n && n.nodeType === 1) { const c = getComputedStyle(n).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)' && !/, 0\)$/.test(c)) return { el: n.tagName.toLowerCase() + '.' + String(n.className).split(' ')[0], c }; n = n.parentElement; } return { el: 'body', c: getComputedStyle(document.body).backgroundColor }; };
    for (const el of document.querySelectorAll('.tt-part, .tt-part > i, .pp-seg, .eprog-seg')) { const c = getComputedStyle(el); const rc = el.getBoundingClientRect();
      out.items.push({ cls: el.className || ('i in ' + el.parentElement.className), tag: el.tagName.toLowerCase(), state: el.getAttribute('data-state') || el.parentElement.getAttribute('data-state'), text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 30), color: c.color, bg: c.backgroundColor, h: c.height, rect: [rc.x, rc.y, rc.width, rc.height].map(Math.round), ground: bgOf(el.parentElement) }); }
    return out; });
  await p.screenshot({ path: `${D}/shot-${theme}-834x1194-nowseg.png`, clip: { x: 0, y: 0, width: 834, height: 420 } });
  fs.writeFileSync(`${D}/raw-nowseg-${theme}.json`, JSON.stringify(r, null, 1));
  console.log(theme, r.items.length, JSON.stringify(r.items.slice(0, 14)), 'sends', state.sends);
  await b.close();
})();
