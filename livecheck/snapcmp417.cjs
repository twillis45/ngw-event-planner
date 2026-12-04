// Compare two snap417 runs for the #417 default flip.
// Usage: node livecheck/snapcmp417.cjs <old snap.json> <new snap.json>
// Pairs (new variant <- old variant): default<-newnew, oldold<-default, shellold(shell marks)<-default, partsold(parts marks)<-shellnew(shell new, parts old)
const fs = require('fs');
const [A, B] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const SIZES = [390, 820, 1194, 1440];
const setDiff = (a = [], b = []) => { const x = new Set(a), y = new Set(b); return { gone: [...x].filter((v) => !y.has(v)), added: [...y].filter((v) => !x.has(v)) }; };
const PAIRS = [['default', 'newnew', 'full'], ['newnew', 'newnew', 'full'], ['oldold', 'default', 'full'], ['shellold', 'default', 'shell'], ['partsold', 'default', 'parts']];
let bad = 0;
for (const [nv, ov, mode] of PAIRS) for (const w of SIZES) {
  const n = B[`${nv}@${w}`], o = A[`${ov}@${w}`]; if (!n || !o) { console.log(`MISS ${nv}@${w} vs ${ov}`); bad++; continue; }
  if (n.err || o.err) { console.log(`ERR  ${nv}@${w}: ${n.err || ''} | old ${o.err || ''}`); bad++; continue; }
  const shellSame = n.marks.shellNew === o.marks.shellNew && n.marks.ttBar === o.marks.ttBar && JSON.stringify(n.tabs) === JSON.stringify(o.tabs);
  const partsSame = n.marks.kitParts === o.marks.kitParts;
  const tabs = JSON.stringify(n.tabs) === JSON.stringify(o.tabs); const rail = setDiff(o.rail, n.rail); const heads = setDiff(o.heads, n.heads); const ctrls = setDiff(o.ctrls, n.ctrls);
  let ok;
  if (mode === 'shell') ok = shellSame; else if (mode === 'parts') ok = n.marks.kitParts === false; else ok = shellSame && partsSame && n.panes === o.panes && !rail.gone.length && !rail.added.length;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'DIFF'} new ${nv}@${w} vs old ${ov} [${mode}] marks ${JSON.stringify(n.marks)}${JSON.stringify(n.marks) === JSON.stringify(o.marks) ? ' (same)' : ' old ' + JSON.stringify(o.marks)} tabs ${tabs ? 'same' : JSON.stringify(o.tabs) + ' -> ' + JSON.stringify(n.tabs)} panes ${o.panes}->${n.panes}`
    + ` rail -${rail.gone.length}/+${rail.added.length} heads -${heads.gone.length}/+${heads.added.length} ctrls -${ctrls.gone.length}/+${ctrls.added.length} errs ${n.errs.length} side ${n.side}`
    + (rail.gone.length + rail.added.length ? ` RAIL ${JSON.stringify(rail)}` : '') + ((mode === 'full' && heads.gone.length + heads.added.length) ? ` HEADS ${JSON.stringify(heads)}` : ''));
}
console.log(bad ? `DIFFS ${bad}` : 'ALL MATCH');
