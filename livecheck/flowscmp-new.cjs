// Diff two flows-new.cjs runs. Usage: node livecheck/flowscmp-new.cjs <baseline flows.json> <new flows.json>
const fs = require('fs');
const [A, B] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
// The version line carries the build's short sha (digits already masked): normalize it so a deploy alone isn't a change.
const N = (v) => String(v).replace(/\([0-9a-f#]{2,7}\)/g, '(sha)');
const sd = (a = [], b = []) => { a = a.map(N); b = b.map(N); return sd0(a, b); };
const sd0 = (a = [], b = []) => { const x = new Set(a), y = new Set(b); return { gone: [...x].filter((v) => !y.has(v)), added: [...y].filter((v) => !x.has(v)) }; };
let diffs = 0;
for (const k of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
  const a = A[k], b = B[k]; if (!a || !b) { console.log(`${!a ? 'NEW ' : 'GONE'} ${k}`); diffs++; continue; }
  if (a.err || b.err) { console.log(`${a.err === b.err ? 'same' : 'DIFF'} ${k} err old=${a.err || '-'} new=${b.err || '-'}`); if (a.err !== b.err) diffs++; continue; }
  const h = sd(a.heads, b.heads), c = sd(a.ctrls, b.ctrls); const marks = ['kit', 'gk', 'sheet', 'side'].filter((m) => JSON.stringify(a[m]) !== JSON.stringify(b[m]));
  const dl = JSON.stringify(a.dialogs) !== JSON.stringify(b.dialogs); const er = b.errs.length - a.errs.length;
  const same = !h.gone.length && !h.added.length && !c.gone.length && !c.added.length && !marks.length && !dl && er <= 0;
  if (!same) diffs++;
  console.log(`${same ? 'same' : 'DIFF'} ${k}` + (same ? '' : ` marks ${JSON.stringify(marks.map((m) => [m, a[m], b[m]]))} heads -${JSON.stringify(h.gone)} +${JSON.stringify(h.added)} ctrls -${JSON.stringify(c.gone.slice(0, 8))} +${JSON.stringify(c.added.slice(0, 8))}${dl ? ` dialogs ${JSON.stringify(a.dialogs)}->${JSON.stringify(b.dialogs)}` : ''} errs ${a.errs.length}->${b.errs.length}`));
}
console.log(diffs ? `DIFFS ${diffs}` : 'NO CHANGE');
