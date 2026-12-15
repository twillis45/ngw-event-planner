import fs from 'node:fs';
const S = '/private/tmp/claude-501/s/510490168880/scratchpad/hts/';
const load = (b) => fs.existsSync(S + b + '/cells.jsonl') ? fs.readFileSync(S + b + '/cells.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
const ids = (c) => [c.tag, c.key, c.vp, c.tz, c.hh + ':' + c.mm, c.neu, c.theme, c.calm ? 'C' : 'N'].join('|');
const nums = (t) => [...(t || '').matchAll(/\b(\d+) late\b/g)].map((m) => Number(m[1]));
function verdict(c) {
  const v = []; if (c.err) return ['ERR ' + c.err.slice(0, 60)];
  const n = c.next; const said = n ? [n.tile, n.rail, n.railToday].filter(Boolean).join(' | ') : '';
  const lateOnScreen = n && (n.thenLate.length > 0 || /\blate\b/.test(n.railToday || '') || /\blate\b/.test(n.tileWords || '') || c.seed.late > 0);
  if (n && c.neu) {
    if (/nothing due today/i.test(said) && (c.seed.late > 0 || n.thenLate.length)) v.push('R2 nothing-due-over-late');
    const tl = (n.tileWords || '').match(/(\d+) late/); const rl = (n.railBadge || '').match(/(\d+)/);
    if (tl && rl && tl[1] !== rl[1]) v.push('TILE!=RAIL ' + tl[1] + '/' + rl[1]);
    if (tl && c.seed.late > 0 && Number(tl[1]) !== c.seed.late && c.key.startsWith('quiet')) v.push('WRONG-N tile ' + tl[1] + ' seed ' + c.seed.late);
    if (tl && c.seed.late === 0 && c.key.startsWith('quiet')) v.push('N-LATE-WITH-NONE tile ' + tl[1]);
    if (!tl && c.key.startsWith('quiet') && c.seed.late > 0 && n.tile) v.push('LATE-NOT-SAID');
    // other late counts on the same screen
    const others = nums(n.text).filter((x) => tl && x !== Number(tl[1]));
    if (tl && others.length) v.push('OTHER-COUNTS ' + [...new Set(others)].join(','));
    if (n.tileN === '0' && c.seed.dueToday > 0 && n.tile) v.push('DUE-TODAY-N-WRONG tileN ' + n.tileN);
  }
  if (c.calm) { const k = c.calm; const lateRow = k.asideShown && k.asideRows.some((r) => /\blate\b/i.test(r.text)); const lateThen = k.asideShown && k.asideRows.some((r) => !r.lead && /\blate\b/i.test(r.text));
    if (lateThen && k.waitShown) v.push('R1 wait-over-late'); else if (lateRow && k.waitShown) v.push('R1lead wait kept over a late LEAD');
    if (!lateRow && !k.waitShown && c.vp !== 'W1023') v.push('R1b wait hidden with no late row (shown=' + k.waitShown + ' aside=' + k.asideShown + ')');
    if (k.srHasWait && lateThen) v.push('R1-SR wait read to screen reader over late');
    if (/has-late-then/.test(k.cls) && !k.asideShown && !k.waitShown) v.push('R1c line gone with aside hidden'); }
  if (!c.neu && c.bodyText) { if (/Everything else can wait/.test(c.bodyText)) v.push('default look has wait line'); if (/nothing due today/i.test(c.bodyText) && c.seed.late) v.push('default nothing-due-over-late'); }
  return v;
}
const L = load('live'), M = load('merge'); const mk = (a) => Object.fromEntries(a.map((c) => [ids(c), c]));
const lm = mk(L), mm = mk(M); const keys = [...new Set([...Object.keys(lm), ...Object.keys(mm)])].sort();
let cnt = { live: {}, merge: {} }; const rows = [];
for (const k of keys) { const a = lm[k], b = mm[k]; const va = a ? verdict(a) : ['(no live cell)'], vb = b ? verdict(b) : ['(no merge cell)'];
  for (const [w, v] of [['live', va], ['merge', vb]]) for (const x of v) { const t = x.split(' ')[0]; cnt[w][t] = (cnt[w][t] || 0) + 1; }
  if (va.join() !== vb.join() || vb.length) rows.push(k + '\n   live : ' + va.join('; ') + '\n   merge: ' + vb.join('; ')); }
console.log('cells live', L.length, 'merge', M.length); console.log(JSON.stringify(cnt));
const grp = {}; for (const r of rows) { const [k, a, b] = r.split('\n'); const key = b.replace(/\d+/g, 'N'); (grp[key] = grp[key] || []).push(k); }
for (const [k, v] of Object.entries(grp)) console.log('\n' + k + '  x' + v.length + '\n   e.g. ' + v.slice(0, 6).join(' ; '));
console.log('\n=== table: next cells at D/IL/PL, per key (live tile | merge tile | merge other counts | seed late/due) ===');
const pick = (m, k) => m[k];
for (const key of [...new Set(M.filter((c) => c.tag === 'next' && c.neu && c.tz === 'UTC' && c.theme === 'dark').map((c) => c.key))]) for (const vp of ['D', 'PL']) {
  const id = ['next', key, vp, 'UTC', '10:0', true, 'dark', 'N'].join('|'); const a = lm[id], b = mm[id]; if (!b) continue;
  const t = (c) => c && c.next ? (c.next.tileWords || '(no tile)') + ' / rail:' + (c.next.railBadge || c.next.railToday || '-') : '(none)';
  console.log(key.padEnd(28), vp.padEnd(3), 'live:', t(a).padEnd(34), 'merge:', t(b).padEnd(34), 'otherCounts:', JSON.stringify([...new Set(nums(b.next && b.next.text))]), 'seed', b.seed.late + '/' + b.seed.dueToday, 'tileN', b.next && b.next.tileN, 'then', JSON.stringify(b.next && b.next.thenLate.slice(0, 1)));
}
console.log('\n=== tz cells (merge) ===');
for (const c of M.filter((c) => c.tz !== 'UTC' || c.hh !== 10)) console.log(c.key.padEnd(22), c.tz, c.hh + ':' + c.mm, '| seed', c.seed.late + '/' + c.seed.dueToday, '| tile', c.next && c.next.tile, '| today', c.next && c.next.railToday);
