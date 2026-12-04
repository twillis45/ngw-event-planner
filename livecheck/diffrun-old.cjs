// Diff two old-path run folders step by step (the _<step>.log files), after normalizing build-specific noise.
// Usage: node livecheck/diffrun-old.cjs <old dir> <new dir>
const fs = require('fs'); const [A, B] = process.argv.slice(2);
const norm = (s) => s.split('\n').filter((l) => !/sentry|cloudflare|turnstile|posthog|DeprecationWarning/i.test(l)).map((l) => l
  .replace(/https:\/\/events\.noguessworksystems\.com\/[^\s"')]*/g, 'URL')
  .replace(/[?&](shell|parts)=old/g, '')
  .replace(/\b[0-9a-f]{7,40}\b/g, 'SHA')
  .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z?/g, 'TS')
  .replace(/\b\d+(\.\d+)?\s?(ms|s)\b/g, 'DUR')
  .replace(/writes stopped \d+/g, 'writes stopped N')
  .replace(/v2026\.\d\d\.\d\d\.\d+/g, 'VER')).join('\n');
const logs = (d) => fs.readdirSync(d).filter((f) => /^_.*\.log$/.test(f) && f !== '_run-all.log');
let n = 0;
for (const f of [...new Set([...logs(A), ...logs(B)])].sort()) {
  if (!fs.existsSync(`${A}/${f}`) || !fs.existsSync(`${B}/${f}`)) { console.log(`ONLY-IN-${fs.existsSync(`${A}/${f}`) ? 'OLD' : 'NEW'} ${f}`); continue; }
  const a = norm(fs.readFileSync(`${A}/${f}`, 'utf8')).split('\n'), b = norm(fs.readFileSync(`${B}/${f}`, 'utf8')).split('\n');
  const sa = new Set(a), sb = new Set(b); const gone = a.filter((l) => !sb.has(l)), added = b.filter((l) => !sa.has(l));
  if (!gone.length && !added.length) { console.log(`same ${f}`); continue; }
  n++; console.log(`DIFF ${f}`); gone.slice(0, 6).forEach((l) => console.log('  - ' + l.slice(0, 300))); added.slice(0, 6).forEach((l) => console.log('  + ' + l.slice(0, 300)));
}
console.log(n ? `DIFF-STEPS ${n}` : 'NO CHANGE');
