// Round 2 coverage: unique inventoried screens reached / inventoried, per axis, from the sweep (door opens) and the round 1 crawl (BFS clicks).
// A screen counts as reached when a recorded screen's title matches the inventory title (normalized). Duplicate visits are never counted twice.
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
const CUTOFF = Number(process.env.DE_CUTOFF || 0) || statSync('/private/tmp/claude-501/s/510490168880/scratchpad/q1.stage').mtimeMs;
const D = new URL('../data/', import.meta.url).pathname;
const inv = JSON.parse(readFileSync(D + 'inventory.json', 'utf8')).entries;
const norm = (t) => String(t || '').toLowerCase().replace(/[‘’']/g, "'").replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
const byDoor = new Map(); // inventory id -> Set(vp|look|source) reached by door key, independent of title wording
const addId = (id, vp, look, src) => { if (!byDoor.has(id)) byDoor.set(id, new Set()); byDoor.get(id).add([vp, look, src].join('|')); };
const idsForDoor = (k) => { const v = k.slice(k.indexOf(':') + 1); if (k.startsWith('tab:')) return inv.filter((e) => e.id === k).map((e) => e.id); if (k.startsWith('sec:')) return inv.filter((e) => (e.reach || []).some((r) => r.includes('[data-yp-section=' + v + ']'))).map((e) => e.id); if (k === 'part:datetime') return inv.filter((e) => (e.reach || []).some((r) => r.includes('data-yp-part=datetime'))).map((e) => e.id); if (k === 'btn:Search') return ['palette:search'].filter((x) => inv.some((e) => e.id === x)); if (k === 'btn:Settings') return ['sheet:settings']; if (k === 'btn:Feeling stuck?') return ['sheet:help']; return []; };
const seen = new Map(); // title -> Set(vp|look|source)
const add = (t, vp, look, src) => { const k = norm(t); if (!k) return; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k).add([vp, look, src].join('|')); };
for (const f of readdirSync(D)) {
  if (/^sweep-(?!summary|disabled|flags).*\.json$/.test(f) && statSync(D + f).mtimeMs >= CUTOFF) { const c = JSON.parse(readFileSync(D + f, 'utf8')); for (const d of c.doors || []) if (d.reached) { for (const id of idsForDoor(d.key)) addId(id, c.cell.vpk, c.cell.look, 'sweep'); for (const t of [d.title, ...(d.newHeads || []), ...(d.heads || [])]) add(t, c.cell.vpk, c.cell.look, 'sweep'); } }
  if (/^crawl-.*\.json$/.test(f)) { const c = JSON.parse(readFileSync(D + f, 'utf8')); for (const [k, v] of Object.entries(c.screens || {})) { const p = k.split('|'); add(p[1], c.cfg.vpk, c.cfg.look, 'crawl'); for (const h of (v.heads || []).slice(0, 3)) add(h, c.cfg.vpk, c.cfg.look, 'crawl'); } }
}
const screens = inv.filter((e) => e.population === 'screen');
const rows = screens.map((e) => { const base = norm(String(e.title).replace(/\s*\([^)]*\)\s*$/, '')); const s0 = seen.get(norm(e.title)) || seen.get(base); const s1 = byDoor.get(e.id); const s = s0 || s1 ? new Set([...(s0 || []), ...(s1 || [])]) : null; const vps = new Set(), looks = new Set(), combos = new Set(); if (s) for (const x of s) { const [vp, look] = x.split('|'); vps.add(vp); looks.add(look); combos.add(vp + '|' + look); } return { id: e.id, title: e.title, reached: !!s, vps: [...vps], looks: [...looks], combos: combos.size }; });
const reached = rows.filter((r) => r.reached);
const out = { inventoriedScreens: screens.length, reachedScreens: reached.length, unreached: rows.filter((r) => !r.reached).map((r) => r.id + ' (' + r.title + ')'), rule1_everyViewportAndLookAtLeastOnce: rows.filter((r) => r.combos === 10).length, perViewport: {}, perLook: {} };
for (const v of ['d1440', 't1180', 't820', 'p390', 'l844']) out.perViewport[v] = rows.filter((r) => r.vps.includes(v)).length;
for (const l of ['default', 'neu']) out.perLook[l] = rows.filter((r) => r.looks.includes(l)).length;
writeFileSync(D + 'coverage.json', JSON.stringify({ summary: out, rows }, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
