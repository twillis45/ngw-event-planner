// Prints the generated tables of the Round 2 section (matrix definition counts, per-axis coverage, per-cell table, disabled list, tier 2) as markdown.
import { readFileSync, readdirSync, statSync } from 'node:fs';
const D = new URL('../data/', import.meta.url).pathname;
const J = (f) => JSON.parse(readFileSync(D + f, 'utf8'));
const CUT = statSync('/private/tmp/claude-501/s/510490168880/scratchpad/q1.stage').mtimeMs;
const cells = readdirSync(D).filter((f) => /^sweep-(?!summary|disabled|flags).*\.json$/.test(f) && statSync(D + f).mtimeMs >= CUT).map((f) => J(f));
const parse = (c) => ({ plan: c.cell.type, state: c.cell.state, vp: c.cell.vpk, look: c.cell.look, theme: c.cell.theme, rot: c.cell.rot });
const rows = cells.map((c) => ({ ...parse(c), doors: c.doors.length, reached: c.doors.filter((d) => d.reached).length, na: c.doors.filter((d) => d.reached === false && /no such door/.test(d.why || '')).length, unreached: c.doors.filter((d) => d.reached === false && !/no such door/.test(d.why || '')).map((d) => d.key), controls: c.doors.reduce((s, d) => s + (d.reached ? d.controls || 0 : 0), 0), disabled: c.doors.reduce((s, d) => s + ((d.reached && d.disabled) || []).length, 0), noexit: c.doors.filter((d) => d.exit === 'NONE').length, stacked: c.doors.filter((d) => d.rot && d.rot.stacked).length, errs: (c.errors || []).length }));
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : 'n/a');
const out = [];
const axis = (title, key, vals) => { out.push(`**${title}**\n\n| ${key} | cells | doors opened / doors present | per-cell range of doors opened |\n|---|---|---|---|`); for (const v of vals) { const r = rows.filter((x) => x[key] === v); const d = r.reduce((s, x) => s + x.doors - x.na, 0), o = r.reduce((s, x) => s + x.reached, 0); out.push(`| ${v} | ${r.length} | ${o} / ${d} (${pct(o, d)}) | ${r.length ? Math.min(...r.map((x) => x.reached)) + ' to ' + Math.max(...r.map((x) => x.reached)) : '-'} |`); } out.push(''); };
axis('By viewport', 'vp', ['d1440', 't1180', 't820', 'p390', 'l844']);
axis('By look', 'look', ['default', 'neu']);
axis('By theme', 'theme', ['dark', 'light']);
axis('By state', 'state', ['new', 'mid', 'nearly', 'done', 'late', 'over', 'under', 'nodate', 'noguests']);
const plans = [...new Set(rows.map((x) => x.plan))].sort();
out.push(`**By plan type** (${plans.length} types seeded)\n\n| plan | cells | viewport and look | doors opened / present | unreached |\n|---|---|---|---|---|`);
for (const p of plans) { const r = rows.filter((x) => x.plan === p); out.push(`| ${p} | ${r.length} | ${[...new Set(r.map((x) => x.vp + ' ' + x.look + ' ' + x.theme))].join('; ')} | ${r.reduce((s, x) => s + x.reached, 0)} / ${r.reduce((s, x) => s + x.doors - x.na, 0)} | ${[...new Set(r.flatMap((x) => x.unreached))].join(', ') || 'none'} |`); }
out.push('', '**Per-cell table** (every cell run; "present" excludes doors that do not exist in that cell, such as Co-hosts on a plan type without it)\n', '| cell | doors present | opened | unreached | controls on opened doors | disabled | rotation: second layer | needed more than one exit |\n|---|---|---|---|---|---|---|---|');
for (const c of cells.sort((a, b) => a.id.localeCompare(b.id))) { const x = rows[cells.indexOf(c)]; out.push(`| ${c.id} | ${x.doors - x.na} | ${x.reached} | ${x.unreached.join(', ') || '-'} | ${x.controls} | ${x.disabled} | ${x.rot ? x.stacked : 'not turned'} | ${x.noexit} |`); }
// tier 2
const t2 = readdirSync(D).filter((f) => /^tier2-.*\.json$/.test(f)).map((f) => J(f));
if (t2.length) { out.push('', '**Tier 2 (one hop past a door: Settings sections and deep links)**\n', '| cell | page | opened | title | clipped | h-overflow | controls | exits |\n|---|---|---|---|---|---|---|---|'); for (const c of t2) for (const p of c.pages) out.push(`| ${c.vpk} ${c.look} | ${p.name} | ${p.reached === false ? 'no (' + p.why + ')' : 'yes'} | ${(p.title || (p.heads || [])[0] || '').slice(0, 40)} | ${p.clipped ? 'YES' : 'no'} | ${p.hOverflow ? 'YES' : 'no'} | ${p.controls ?? ''} | ${(p.exits || []).join(' / ')} |`); }
console.log(out.join('\n'));
