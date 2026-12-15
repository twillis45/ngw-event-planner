// Round-3 coverage: of the 52 screens round 2 left unreached, which does a round-3 crawl now reach? Same title rule as round 2 (coverage.mjs).
import fs from 'node:fs';
const R2 = '/private/tmp/claude-501/s/510490168880/scratchpad/r2/hostv2/review-artifacts/dead-ends-audit/data/';
const R3 = '/private/tmp/claude-501/s/510490168880/scratchpad/r3crawl/data/';
const inv = JSON.parse(fs.readFileSync(R2 + 'inventory.json', 'utf8')).entries;
const cov = JSON.parse(fs.readFileSync(R2 + 'coverage.json', 'utf8'));
const norm = (t) => String(t || '').toLowerCase().replace(/[‘’']/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
const seen = new Map();
const add = (t, src) => { const k = norm(t); if (!k) return; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add(src); };
for (const f of fs.readdirSync(R3).filter((x) => /^crawl-.*\.json$/.test(x))) {
  const c = JSON.parse(fs.readFileSync(R3 + f, 'utf8'));
  for (const [k, v] of Object.entries(c.screens || {})) { const p = k.split('|'); add(p[1], f); for (const h of (v.heads || []).slice(0, 3)) add(h, f); if (v.title) add(v.title, f); if (v.pane) add(v.pane, f); }
}
const un = cov.rows.filter((r) => !r.reached);
const rows = un.map((r) => { const e = inv.find((x) => x.id === r.id); const base = norm(String(e.title).replace(/\s*\([^)]*\)\s*$/, '')); const s = seen.get(norm(e.title)) || seen.get(base); return { id: r.id, title: e.title, nowReached: !!s, via: s ? [...s].slice(0, 2) : [] }; });
const got = rows.filter((r) => r.nowReached);
const out = { before: cov.summary.reachedScreens, inventoried: cov.summary.inventoriedScreens, newlyReached: got.length, after: cov.summary.reachedScreens + got.length, stillUnreached: rows.filter((r) => !r.nowReached).map((r) => r.id + ' (' + r.title + ')'), reachedNow: got };
fs.writeFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/r3data-coverage.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify({ before: out.before, after: out.after, newlyReached: out.newlyReached, of: out.inventoried }), '\n', got.map((r) => r.id + ' <- ' + r.via[0]).join('\n'));
