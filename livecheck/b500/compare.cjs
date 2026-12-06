// BEFORE→AFTER money figures per plan/screen/viewport (plans are seeded identically in both runs).
//   node compare.cjs > compare.md
const B = require('./before/results.json'); const A = require('./after/results.json');
const screens = (v) => { const o = {}; if (!v || v.err) return o;
  if (v.home) o['Next step (home hero)'] = v.home.figures || [];
  if (v.part) { o['Your money part: hero'] = [v.part.hero]; o['Your money part: lead'] = [v.part.lead]; o['Your money part: steps'] = v.part.steps; o['Your money part: cost rows'] = v.part.rows; }
  if (v.sheet && !v.sheet.err) { o['Money sheet: text $'] = v.sheet.figures; o['Money sheet: bar key'] = v.sheet.keyParts.concat(v.sheet.cap ? [v.sheet.cap] : []); o['Money sheet: rows'] = v.sheet.rows; }
  if (v.food && !v.food.err) { o['Food page per-head'] = [v.food.partPerHead && v.food.partPerHead.replace(/^.*?(\$[\d,]+–)/, '$1')]; o['Food sheet per-head'] = [v.food.sheetPerHead]; o['Food sheet $'] = v.food.sheetFigures;
    if (v.food.store) o['Food sheet turkey price'] = [v.food.store.fprice]; }
  if (v.optrows) o['Budget question rows'] = v.optrows;
  if (v.money) { const s = screens(v.money); for (const k in s) o['(ask plan) ' + k] = s[k]; }
  return o; };
const out = ['| viewport | plan | screen | BEFORE | AFTER | moved |', '|---|---|---|---|---|---|']; const moved = [];
for (const rb of B.runs) { const ra = A.runs.find((r) => r.vp === rb.vp && r.theme === rb.theme); if (!ra) continue;
  for (const plan of Object.keys(rb.plans)) { if (plan === 'whatsNew') continue; const sb = screens(rb.plans[plan]), sa = screens(ra.plans[plan]);
    for (const k of new Set([...Object.keys(sb), ...Object.keys(sa)])) { const b = (sb[k] || []).filter(Boolean).join(' · '), a = (sa[k] || []).filter(Boolean).join(' · ');
      const m = b !== a; out.push(`| ${rb.vp} ${rb.theme} | ${plan} | ${k} | ${b.replace(/\|/g, '/') || '—'} | ${a.replace(/\|/g, '/') || '—'} | ${m ? 'MOVED' : ''} |`);
      if (m) moved.push(`${rb.vp} ${rb.theme} ${plan} / ${k}: "${b}" → "${a}"`); } } }
console.log(out.join('\n')); console.log('\n## Moved\n'); console.log(moved.map((x) => '- ' + x).join('\n'));
