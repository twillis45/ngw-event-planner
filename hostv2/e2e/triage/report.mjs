// Turns the triage JSON into the matrix and the ranked lists (markdown to stdout, scored JSON next to the input).
//   node e2e/triage/report.mjs out/run-a.json out/run-b.json out/run-c.json > matrix.md
// A cell is five letters: A action present, V in the initial viewport (fully, no scrolling), R reachable (>= 44x44, nothing on top,
// not clipped by an overflow box), M main information in the viewport and not truncated or covered, T survives rotation.
// A letter is "." when it fails, "-" when it does not apply (read-only by design, no rotation cell, or nothing to compare).
import fs from 'node:fs';
import { DECL } from './declared.mjs';

const files = process.argv.slice(2);
// later files override earlier ones for the same screen x viewport (a targeted re-run replaces a record that could not be reached)
const merged = new Map();
for (const f of files) for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).results) { if (r.status === 'session-failed') continue; const k = r.screen + '|' + r.viewport; if (!(merged.has(k) && merged.get(k).status === 'measured' && r.status !== 'measured')) merged.set(k, r); }
const recs = [...merged.values()];
const VPS = ['phone', 'phone-small', 'ipad-portrait', 'ipad-landscape', 'desktop'];
const CHROME = /^(Back|More|Done|Close|‹|Settings|Search|Rename|Next step|Your plan|The Day|After|Open the calendar|Months|…)/i;

const declOf = (id0) => { const id = id0.replace(/ \(docked card\)$/, ''); return DECL[id] || DECL[id.replace(/-opened$/, '')] || DECL[id.replace(/^trip-/, '').replace(/-opened$/, '')] || DECL[id.replace(/-opened$/, '').replace(/^trip-/, '')] || {}; };
const okMain = (m) => m && m.text != null && m.inInitialViewport && !m.truncated && !m.coveredBy && !m.clippedBy;
const inFoldOk = (d) => d && d.found && d.inInitialViewport && !d.coveredBy;

function cellOf(r) {
  const decl = declOf(r.screen);
  const m = r.m; if (!m) return null;
  const d = m.declared;
  const autoPrimary = (m.auto || []).filter((a) => !CHROME.test(a.label));
  const none = !!decl.none;
  const A = none ? '-' : d.found ? 'A' : '.';
  const V = none || !d.found ? (none ? '-' : '.') : (d.inInitialViewport ? 'V' : '.');
  const R = none || !d.found ? (none ? '-' : '.') : (d.reachable ? 'R' : '.');
  const M = m.main && m.main.text != null ? (okMain(m.main) ? 'M' : '.') : '.';
  let T = '-';
  if (r.mRot) {
    const rd = r.mRot.declared;
    T = none ? (r.mRot.main && okMain(r.mRot.main) ? 'T' : '.') : (rd.found && rd.inInitialViewport && rd.reachable && okMain(r.mRot.main) ? 'T' : '.');
  }
  const compete = autoPrimary.filter((a) => a.inInitialViewport && ['cta', 'primary', 'is-lit', 'neu-af-cta', 'shell-cta'].includes(a.marker));
  // distinct labels only (a lit toggle pair is one question, not two competing actions)
  const competing = [...new Set(compete.map((a) => a.label))];
  const disagree = d.found && autoPrimary.length && !autoPrimary.some((a) => a.label === d.label) ? { declared: d.label, auto: autoPrimary.slice(0, 3).map((a) => a.label) } : null;
  // score: how bad, with the numbers
  let score = 0; const why = [];
  if (!none && !d.found) { score += 6; why.push('declared action not on screen (regex ' + (decl.action || decl.actionSel || 'none declared') + '); auto-marked: ' + (autoPrimary.map((a) => a.label).slice(0, 2).join(' / ') || 'none')); }
  if (d.found && !d.inInitialViewport) { score += 3 + Math.min(3, d.vhBelowFold || 0); why.push('action "' + d.label + '" ' + (d.pxBelowFold ? d.pxBelowFold + 'px below the fold (' + d.vhBelowFold + ' viewport-heights)' : d.clippedBy ? 'clipped by ' + d.clippedBy : 'partly outside the viewport')); }
  if (d.found && d.inInitialViewport && d.coveredBy) { score += 4; why.push('action "' + d.label + '" covered by ' + d.coveredBy); }
  if (d.found && d.centreInViewport && !d.target44) { score += 1; why.push('action target ' + d.target + ' (<44)'); }
  if (m.main && m.main.text != null) {
    if (!m.main.inInitialViewport) { score += 3; why.push('main info "' + m.main.text.slice(0, 30) + '" ' + (m.main.pxBelowFold ? m.main.pxBelowFold + 'px below the fold' : 'not fully in viewport')); }
    if (m.main.truncated) { score += 1; why.push('main info truncated (' + m.main.truncated + ')'); }
    if (m.main.coveredBy) { score += 3; why.push('main info covered by ' + m.main.coveredBy); }
  } else { score += 2; why.push('no main info found for ' + (decl.main || 'first heading')); }
  if (r.mRot && T === '.') { score += 2; why.push('after turning to ' + r.rotatedTo + ': ' + (r.mRot.declared.found ? (r.mRot.declared.inInitialViewport ? 'action not reachable' : 'action ' + (r.mRot.declared.pxBelowFold || 0) + 'px below the fold') : 'declared action gone')); }
  if (competing.length > 1) { score += 1; why.push('competing primaries in the first view: ' + competing.slice(0, 4).join(' | ')); }
  return { screen: r.screen, group: r.group, viewport: r.viewport, code: A + V + R + M + T, none, score, why, competing, disagree, declared: d, main: m.main, auto: autoPrimary.map((a) => a.label + '[' + a.marker + (a.inInitialViewport ? '' : ' below ' + a.pxBelowFold) + ']'), rot: r.rotatedTo || null, regime: m.regime && m.regime.bucket, layer: m.layer };
}

// calm-entry/calm-dismissed from the 'ahead' session were measured after the harness had already dismissed the calm entry (a harness fault, fixed in the 'calm' session); they are dropped.
const EXCLUDE = new Set(['calm-dismissed']);
// On a rail layout (>= 1024) a Your-plan row docks a card whose one key is "Open <part>"; the part page is one press further and is its own
// "-opened" screen. The docked card is measured against that key, not against the part page's words.
const hasOpened = (r) => recs.some((x) => x.screen === r.screen + '-opened' && x.viewport === r.viewport && x.status === 'measured');
for (const r of recs) {
  if (r.status !== 'measured' || !r.m || r.w < 1024 || !/part-/.test(r.screen) || /-opened$/.test(r.screen) || !hasOpened(r)) continue;
  const k = (r.m.auto || []).find((a) => /^Open /.test(a.label));
  r.screen = r.screen + ' (docked card)';
  r.m.declared = k ? { found: true, ...k } : { found: false };
  r.dockedCard = true;
}
const cells = recs.filter((r) => r.status === 'measured' && !EXCLUDE.has(r.screen) && !(r.screen === 'calm-entry' && r.session === 'ahead')).map(cellOf).filter(Boolean);
const unreached = recs.filter((r) => r.status !== 'measured');
const screens = [...new Set(cells.map((c) => c.screen))];
const by = (s, v) => cells.find((c) => c.screen === s && c.viewport === v);

const out = [];
out.push('| Screen | ' + VPS.join(' | ') + ' |', '|---|' + VPS.map(() => '---').join('|') + '|');
for (const s of screens) out.push('| `' + s + '` | ' + VPS.map((v) => { const c = by(s, v); return c ? '`' + c.code + '`' : 'not reached'; }).join(' | ') + ' |');
console.log('<!-- MATRIX -->\n' + out.join('\n'));

const agg = screens.map((s) => { const cs = cells.filter((c) => c.screen === s); const total = cs.reduce((a, c) => a + c.score, 0); const worst = cs.slice().sort((a, b) => b.score - a.score)[0]; return { screen: s, group: cs[0].group, total, cells: cs.length, worst }; }).sort((a, b) => b.total - a.total);
console.log('\n<!-- RANK -->\n| # | Screen | Score (sum over viewports) | Worst cell | The numbers |\n|---|---|---|---|---|');
agg.slice(0, 25).forEach((a, i) => console.log('| ' + (i + 1) + ' | `' + a.screen + '` | ' + a.total + ' | ' + a.worst.viewport + ' (' + a.worst.score + ') | ' + a.worst.why.slice(0, 3).join('; ').replace(/\|/g, '/') + ' |'));

console.log('\n<!-- NOACTION -->');
const absent = cells.filter((c) => !c.none && !c.declared.found);
const bySc = {}; for (const c of absent) (bySc[c.screen] = bySc[c.screen] || []).push(c);
for (const [s, cs] of Object.entries(bySc)) console.log('- `' + s + '`: declared action ("' + declOf(s).why + '") not found at ' + cs.map((c) => c.viewport).join(', ') + '. Auto-marked on screen: ' + (cs[0].auto.slice(0, 3).join('; ') || 'none'));
console.log('\n<!-- NOAUTO -->');
const noAuto = {}; for (const c of cells) if (!c.none && c.auto.length === 0) (noAuto[c.screen] = noAuto[c.screen] || new Set()).add(c.viewport);
for (const [s, vs] of Object.entries(noAuto)) console.log('- `' + s + '`: the app marks no primary control (declared: ' + declOf(s).why + ') at ' + [...vs].join(', '));
console.log('\n<!-- COMPETING -->');
const comp = {}; for (const c of cells) if (c.competing.length > 1) (comp[c.screen] = comp[c.screen] || []).push(c);
for (const [s, cs] of Object.entries(comp)) console.log('- `' + s + '` (' + cs.map((c) => c.viewport).join(', ') + '): ' + cs[0].competing.slice(0, 5).join(' | '));
console.log('\n<!-- DISAGREE -->');
const dis = {}; for (const c of cells) if (c.disagree) (dis[c.screen] = dis[c.screen] || []).push(c);
for (const [s, cs] of Object.entries(dis)) console.log('- `' + s + '` (' + cs.map((c) => c.viewport).join(', ') + '): declared "' + cs[0].disagree.declared + '" vs app-marked ' + cs[0].disagree.auto.join(' / '));
console.log('\n<!-- UNREACHED -->');
for (const u of unreached) console.log('- ' + u.viewport + ' `' + u.screen + '`: ' + (u.error || u.status));
fs.writeFileSync(files[0].replace(/\.json$/, '') + '.scored.json', JSON.stringify({ cells, agg: agg.map((a) => ({ screen: a.screen, total: a.total })) }, null, 1));
