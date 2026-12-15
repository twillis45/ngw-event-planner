// Round-4 coverage: every one of the 110 inventoried screens must be ACCOUNTED FOR, counted by this script and not by hand.
// A screen is accounted for when (1) a crawl of rounds 2 to 4 reached it by the round-2 title rule (same rule, so 58 of 110 is the starting point),
// or (2) a round-4 reach recipe opened it and read its heading or marker back (data/reach/*.json, written by zzR4Reach.spec.mjs),
// or (3) data/reasons.json (tag a = reachable locally, recipe written from code, NOT RUN and NOT measured; b = owner call; c = real device/account/third party)
// or (3) data/reasons.json gives it a one-line REASON and an owner tag: (b) owner call, (c) needs a real device or a signed-in account.
// Exit code 1 when any screen is neither reached nor reasoned, or a reason lacks a tag.
//   node r4coverage.mjs [--out file.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(HERE, '..', 'data');
const R2DATA = process.env.R2_CRAWLS || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/hostv2/review-artifacts/dead-ends-audit/data';
const R3DATA = process.env.R3_CRAWLS || '/private/tmp/claude-501/s/510490168880/scratchpad/deadends-r4/hostv2/review-artifacts/dead-ends-audit-r3/data/crawl';
const inv = JSON.parse(fs.readFileSync(path.join(DATA, 'inventory.json'), 'utf8')).entries.filter((e) => e.population === 'screen');
const norm = (t) => String(t || '').toLowerCase().replace(/[‘’']/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
const seen = new Map();
const add = (t, src) => { const k = norm(t); if (!k) return; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add(src); };
const dirs = [R2DATA, R3DATA, DATA];
for (const d of dirs) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter((x) => /^crawl-.*\.json$/.test(x))) {
    const c = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
    for (const [k, v] of Object.entries(c.screens || {})) { const p = k.split('|'); add(p[1], f); for (const h of (v.heads || []).slice(0, 3)) add(h, f); for (const h of (v.allHeads || [])) add(h, f); if (v.title) add(v.title, f); if (v.pane) add(v.pane, f); }
  }
}
// Evidence 2b: the headings, titles and sheet titles every walked step read back (data/walk/*.json, written by zzR4Walk.spec.mjs). Counted as a recipe.
const walkSeen = new Map();
const WD = path.join(DATA, 'walk');
if (fs.existsSync(WD)) for (const f of fs.readdirSync(WD).filter((x) => x.endsWith('.json'))) { const w = JSON.parse(fs.readFileSync(path.join(WD, f), 'utf8')); for (const st of (w.steps || [])) for (const t of [st.title, st.pane, ...(st.heads || [])]) { const k = norm(t); if (k) walkSeen.set(k, w.id); } }
const reach = {};
const RD = path.join(DATA, 'reach');
if (fs.existsSync(RD)) for (const f of fs.readdirSync(RD).filter((x) => x.endsWith('.json'))) { const r = JSON.parse(fs.readFileSync(path.join(RD, f), 'utf8')); if (r.id && r.ok) reach[r.id] = r; }
const reasons = fs.existsSync(path.join(DATA, 'reasons.json')) ? JSON.parse(fs.readFileSync(path.join(DATA, 'reasons.json'), 'utf8')) : {};
const r2 = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(DATA, 'coverage-r2.json'), 'utf8')).rows.filter((x) => x.reached).map((x) => [x.id, true]));
const rows = inv.map((e) => {
  const base = norm(String(e.title).replace(/\s*\([^)]*\)\s*$/, ''));
  const s = seen.get(norm(e.title)) || seen.get(base);
  if (r2[e.id] && !s) return { id: e.id, title: e.title, status: 'reached', by: 'crawl', via: 'round-2 coverage.json' };
  if (s) return { id: e.id, title: e.title, status: 'reached', by: 'crawl', via: [...s].slice(0, 1)[0] };
  const w = walkSeen.get(norm(e.title)) || walkSeen.get(base);
  if (w && !reach[e.id]) return { id: e.id, title: e.title, status: 'reached', by: 'recipe', via: 'walk ' + w };
  if (reach[e.id]) return { id: e.id, title: e.title, status: 'reached', by: 'recipe', via: reach[e.id].seed + ' ' + reach[e.id].vp + ' ' + reach[e.id].look };
  const r = reasons[e.id];
  if (r && r.reason && /^[abc]$/.test(r.tag || '')) return { id: e.id, title: e.title, status: 'reasoned', tag: r.tag, reason: r.reason };
  return { id: e.id, title: e.title, status: r ? 'BAD-REASON' : 'UNACCOUNTED' };
});
const count = (s) => rows.filter((r) => r.status === s).length;
const sum = { inventoried: inv.length, reachedByCrawl: rows.filter((r) => r.by === 'crawl').length, reachedByRecipe: rows.filter((r) => r.by === 'recipe').length, recipeNotRun: rows.filter((r) => r.tag === 'a').length, reasonedB: rows.filter((r) => r.tag === 'b').length, reasonedC: rows.filter((r) => r.tag === 'c').length, unaccounted: count('UNACCOUNTED') + count('BAD-REASON') };
sum.accountedFor = sum.reachedByCrawl + sum.reachedByRecipe + sum.recipeNotRun + sum.reasonedB + sum.reasonedC;
const out = { summary: sum, rows };
const oi = process.argv.indexOf('--out');
if (oi > 0) fs.writeFileSync(process.argv[oi + 1], JSON.stringify(out, null, 1));
console.log(JSON.stringify(sum));
for (const r of rows.filter((x) => x.status === 'UNACCOUNTED' || x.status === 'BAD-REASON')) console.log('  ' + r.status + ' ' + r.id + ' (' + r.title + ')');
process.exit(sum.unaccounted ? 1 : 0);
