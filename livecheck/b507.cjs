// #507 (a helper message says each thing once; owner D9; v2026.12.06.3) live check, read-only on hostv2, signed out.
// Reuses the owner-notes D9 harness (livecheck/owner-1205/d9.cjs: plan "E2E_TEST_ Mom's 80th (copy)", fake helper bringing
// chairs; Space ⋯ → Draft helper messages; reads the composed draft + sms:/mailto: hrefs; NEVER sends; non-GET aborted).
// Per #507: the event name once, "(copy)" once, the date once, parentheses balanced. At 390 and 1194 (dark).
// Usage: node livecheck/b507.cjs <outdir>
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || 'out-b507'); fs.mkdirSync(OUT, { recursive: true });
const rows = []; let bad = 0;
for (const w of [390, 1194]) {
  const raw = execFileSync('node', [path.join(__dirname, 'owner-1205/d9.cjs'), 'dark', String(w)], { cwd: OUT, encoding: 'utf8', timeout: 300000 });
  const r = JSON.parse(raw.slice(raw.indexOf('{')));
  const body = (r.draft && (r.draft.textarea[0] || r.draft.text)) || '';
  const dateM = body.match(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day, [A-Z][a-z]+ \d+/g) || [];
  const opens = (body.match(/\(/g) || []).length, closes = (body.match(/\)/g) || []).length;
  const m = { build: r.build, nameCount: r.nameCount, copyCount: r.copyCount, dateCount: dateM.length, parens: [opens, closes], doubledParen: /\) \(/.test(body),
    // structure only: no person's name is reproduced (greeting word and helper name masked)
    greetingNamed: /^Hi [A-Z][a-z]+\b/m.test(body), lines: body.split('\n').filter(Boolean).length,
    shape: body.split('\n').filter(Boolean).slice(0, 3).map((l) => l.replace(/^Hi [A-Z][a-z]+/, 'Hi <helper>').replace(/Sam Example|Sam\b/g, '<helper>')), sends: r.sends, errs: r.errs.length, caught: (r.caught || []).length };
  const ok = r.nameCount === 1 && r.copyCount <= 1 && m.dateCount <= 1 && opens === closes && !m.doubledParen && r.sends === 0 && r.errs.length === 0;
  if (!ok) bad++; rows.push({ w, ok, ...m }); console.log((ok ? 'ok   ' : 'BAD  ') + `helper message says each thing once @${w} ` + JSON.stringify(m));
}
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
