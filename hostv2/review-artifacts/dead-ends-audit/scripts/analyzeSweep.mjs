// Round 2 roll-up: reads data/sweep-*.json and prints per-axis coverage, rule checks, and the per-cell table. Never counts a duplicate visit twice.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const D = new URL('../data/', import.meta.url).pathname;
const inv = JSON.parse(readFileSync(D + 'inventory.json', 'utf8'));
// Only files written by the final spec (exit regex, More rows, hamburger, settle waits) count; earlier files of the same name are superseded.
import { statSync } from 'node:fs';
const CUTOFF = Number(process.env.DE_CUTOFF || 0) || statSync('/private/tmp/claude-501/s/510490168880/scratchpad/q1.stage').mtimeMs;
const cells = readdirSync(D).filter((f) => /^sweep-(?!summary|disabled|flags).*\.json$/.test(f) && statSync(D + f).mtimeMs >= CUTOFF).map((f) => JSON.parse(readFileSync(D + f, 'utf8')));
const VPS = ['d1440', 't1180', 't820', 'p390', 'l844'], LOOKS = ['default', 'neu'], THEMES = ['dark', 'light'];
const idOf = (d) => (d.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
const reached = new Set(), perAxis = { vp: {}, look: {}, theme: {}, plan: {}, state: {} };
const cellRows = [];
for (const c of cells) {
  const ok = c.doors.filter((d) => d.reached); const notR = c.doors.filter((d) => d.reached === false);
  const ids = new Set(ok.map((d) => d.key + '|' + idOf(d)));
  const a = c.cell;
  for (const [ax, v] of [['vp', a.vpk], ['look', a.look], ['theme', a.theme], ['plan', a.type], ['state', a.state]]) { perAxis[ax][v] ??= new Set(); ok.forEach((d) => perAxis[ax][v].add(d.key)); }
  ok.forEach((d) => reached.add(d.key));
  cellRows.push({ cell: c.id, doors: c.doors.length, reached: ok.length, notReached: notR.length, notReachedKeys: notR.filter((d) => !/no such door/.test(d.why || '')).map((d) => d.key + ' (' + d.why + ')'), noExit: c.doors.filter((d) => d.exit === 'NONE').map((d) => d.key), rotStacked: c.doors.filter((d) => d.rot && d.rot.stacked).map((d) => d.key), controls: ok.reduce((s, d) => s + (d.controls || 0), 0), disabled: ok.reduce((s, d) => s + (d.disabled || []).length, 0), crashes: c.doors.filter((d) => d.crash).length });
}
const out = { cells: cellRows, uniqueDoorKeysReached: reached.size, axis: Object.fromEntries(Object.entries(perAxis).map(([k, m]) => [k, Object.fromEntries(Object.entries(m).map(([v, s]) => [v, s.size]))])) };
writeFileSync(D + 'sweep-summary.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.axis)); console.log('unique door keys reached', reached.size, 'cells', cells.length);
for (const r of cellRows) console.log(r.cell.padEnd(44), 'doors', r.doors, 'reached', r.reached, 'unreached', r.notReachedKeys.length, 'noExit', r.noExit.length, 'stacked', r.rotStacked.join('/'), 'disabled', r.disabled);

// (j) every disabled control met, by screen, with whether a reason is on the page (title, aria-describedby, or helper text near it).
const dis = new Map();
for (const c of cells) for (const d of c.doors) for (const x of (d.disabled || [])) { const k = (d.title || d.key) + ' | ' + x.name; const r = dis.get(k) || { screen: d.title || d.key, control: x.name, cells: 0, explained: 0, near: x.near }; r.cells++; if (x.explained) r.explained++; dis.set(k, r); }
const disRows = [...dis.values()].sort((a, b) => a.screen.localeCompare(b.screen));
writeFileSync(D + 'sweep-disabled.json', JSON.stringify(disRows, null, 1));
console.log('disabled controls (unique screen+name):', disRows.length, 'always unexplained:', disRows.filter((r) => r.explained === 0).length);
// stacked sheet after a turn, exits that are NONE (false positives re-checked in the rerun), clipped or overflowing doors
const bad = [];
for (const c of cells) for (const d of c.doors) { if (d.exit === 'NONE') bad.push(['NOEXIT', c.id, d.key]); if (d.rot && d.rot.stacked) bad.push(['STACKED', c.id, d.key, d.rot.stackTitle]); if (d.clipped) bad.push(['CLIPPED', c.id, d.key]); if (d.hOverflow) bad.push(['HOVERFLOW', c.id, d.key]); if (d.rot && d.rot.lostExit) bad.push(['LOSTEXIT', c.id, d.key]); if (d.rot && d.rot.stateLost) bad.push(['STATELOST', c.id, d.key]); if (d.crash) bad.push(['CRASH', c.id, d.key, d.crash]); }
writeFileSync(D + 'sweep-flags.json', JSON.stringify(bad, null, 1));
const tally = {}; bad.forEach((b) => { tally[b[0]] = (tally[b[0]] || 0) + 1; }); console.log('flags', JSON.stringify(tally));
