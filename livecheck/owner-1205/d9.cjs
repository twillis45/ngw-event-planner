// D9: plan named "E2E_TEST_ Mom's 80th (copy)", fake helper "Todd Example" bringing chairs. Two doors to the helper confirm draft:
// (1) Space → the helper row's lit "Confirm" action / row; (2) Space ⋯ → "Draft helper messages". Read the composed text + any sms:/mailto: href. NEVER sends.
const { open, section, state, build } = require('./lib.cjs'); const fs = require('fs');
(async () => { const theme = process.argv[2] || 'dark'; const w = +(process.argv[3] || 1194); const h = w < 600 ? 844 : 834;
  const ev = JSON.parse(fs.readFileSync(__dirname + '/plans/d9.json', 'utf8')); const { b, p } = await open({ ev, theme, w, h }); await section(p, 'space');
  const kit = p.locator('[data-parts-kit="space"]'); const out = {};
  out.helperRows = await kit.locator('[data-part-rows="helpers"] [data-row]').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ')));
  out.action = await kit.locator('[data-part-action]').innerText().catch(() => null);
  await kit.locator('.pageacts button, button.ic').first().click(); await p.waitForTimeout(800);
  await p.getByText('Draft helper messages', { exact: false }).last().click(); await p.waitForTimeout(1500);
  const read = () => p.evaluate(() => { const s = [...document.querySelectorAll('.sheet')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (!s) return null;
    const ta = [...s.querySelectorAll('textarea')].map((t) => t.value); const hrefs = [...s.querySelectorAll('a[href^="sms:"],a[href^="mailto:"]')].map((a) => decodeURIComponent(a.getAttribute('href')).slice(0, 400));
    return { head: (s.querySelector('.sheet-head') || {}).innerText, text: s.innerText.slice(0, 900), textarea: ta, hrefs }; });
  out.draft = await read();
  const sb = await p.locator('.sheet').last().boundingBox(); await p.screenshot({ path: `D9-${theme}-${w}.png`, clip: { x: sb.x, y: Math.max(0, sb.y), width: sb.width, height: Math.min(h, 520) } });
  const body = (out.draft && (out.draft.textarea[0] || out.draft.text)) || ''; out.copyCount = (body.match(/\(copy\)/g) || []).length; out.nameCount = (body.match(/Mom.s 80th/g) || []).length;
  console.log(JSON.stringify({ build: (await build(p)).slice(0, 8), theme, w, ...out, caught: await p.evaluate(() => window.__caught), errs: state.errs, sends: state.sends }, null, 1)); await b.close(); })();
