// Generic probe: node probe.cjs <plan.json> <section> [theme] [w] — prints build + visible text of the main pane (no screenshots).
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const [pf, sec, theme = 'dark', w = '1194'] = process.argv.slice(2); const ev = JSON.parse(fs.readFileSync(pf, 'utf8'));
  const { b, p } = await open({ ev, theme, w: +w, h: +w < 600 ? 844 : 834 }); if (sec && sec !== '-') await section(p, sec);
  const t = await p.evaluate(() => (document.querySelector('[data-parts-kit], main') || document.body).innerText);
  console.log('BUILD', (await build(p))); console.log(t.slice(0, 3500)); console.log('ERRS', JSON.stringify(state.errs), 'SENDS', state.sends); await b.close(); })();
