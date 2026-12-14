// ─── THE FIELD-JUMP INVENTORY, BY SCRIPT (owner 12/13/2026: "sweep app to make sure the buttons and links go to where the field or input is") ───
// Finds every route literal that sends a host to a field (focusField / anchor / route:{...}) in hostv2/src and src, plus the step vocabulary
// (stepTarget.STEP_TARGETS) and the essentials phaseProgress raises, resolves each with the REAL resolveRoute, and writes the table in
// docs/audits/2026-12-13_FIELD_JUMP_SWEEP.md between the BEGIN/END markers. Run with FIELD_JUMP_WRITE=1 to rewrite it; without it this test
// FAILS if the doc is out of date, and fails for any route that resolves to nothing (a CTA that goes nowhere).
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { resolveRoute } from '@app/lib/routeResolver';
import { STEP_TARGETS } from '@app/lib/stepTarget';
import { deriveEventPhaseProgress } from '@app/lib/phaseProgress';
import { landingSelectors } from '../src/landingTargets.js';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { heroRecord } from '@app/lib/heroAsk';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..', '..');
const DOC = path.join(ROOT, 'docs/audits/2026-12-13_FIELD_JUMP_SWEEP.md');
const walk = (d, out = []) => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { if (n.name === 'node_modules' || n.name === '__tests__' || n.name === '__fixtures__' || n.name === 'dist') continue; const p = path.join(d, n.name); if (n.isDirectory()) walk(p, out); else if (/\.(jsx?|mjs)$/.test(n.name) && !/\.test\./.test(n.name)) out.push(p); } return out; };
const files = [...walk(path.join(ROOT, 'hostv2/src')), ...walk(path.join(ROOT, 'src'))];
const rel = (p) => path.relative(ROOT, p);

// 1. route literals: a line that names a focusField string (or a template), with the label on the same line when there is one
const literals = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((ln, i) => {
    if (/^\s*(\/\/|\*)/.test(ln)) return;
    for (const m of ln.matchAll(/focusField:\s*(?:'([^']+)'|"([^"]+)"|`([^`]*)`)/g)) {
      const ff = m[1] || m[2] || m[3];
      const tab = (ln.match(/tab:\s*'([^']+)'/) || [])[1] || '';
      const label = (ln.match(/(?:label|actionLabel|primaryCta|cta):\s*'([^']+)'/) || [])[1] || '';
      const prev = lines.slice(Math.max(0, i - 2), i + 1).join(' ');
      literals.push({ file: rel(f), line: i + 1, ff, tab: tab || (prev.match(/tab:\s*'([^']+)'/) || [])[1] || '', label, dynamic: !!m[3] && /\$\{/.test(m[3]),
        legacy: f.endsWith(path.join('src', 'App.js')) && !f.includes('hostv2'), eventRoute: /eventId/.test(prev) || /'Command'/.test(prev) });
    }
  });
}
const resolveOf = (r) => { try { return resolveRoute(r); } catch { return null; } };
const landingOf = (res, row) => (row && row.anchor ? 'in-sheet anchor (id="' + row.ff + '"), read by getElementById' : row && row.legacy && !res ? 'legacy app (src/App.js), not the host app' : row && row.eventRoute && !res ? 'switches event (not a field)' : res ? res.kind + (res.focus != null ? ':' + res.focus : '') + (res.anchor ? ' @' + res.anchor : '') : 'UNRESOLVED');
const elementOf = (res) => { const s = landingSelectors(res); return s ? s.map((x) => '`' + x + '`').join(' or ') : 'the screen itself (no single field)'; };

// A focusField that is not a resolveRoute branch but is the id of an element in an open sheet (HostShellV2 reads it with getElementById).
const HOST_SRC = files.filter((f) => f.includes(path.join('hostv2', 'src'))).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const isSheetAnchor = (ff) => HOST_SRC.includes('id="' + ff + '"');
const literalRows = literals.filter((l) => !l.dynamic).map((l) => ({ ...l, res: resolveOf({ tab: l.tab || undefined, focusField: l.ff }) })).map((r) => ({ ...r, anchor: !r.res && isSheetAnchor(r.ff) }));
const dynamicRows = literals.filter((l) => l.dynamic);
const stepRows = Object.entries(STEP_TARGETS).filter(([, v]) => v).map(([k, v]) => {
  const route = typeof v.route === 'function' ? v.route({ vendors: [{ id: 'v1', status: 'Pending', category: 'Caterer' }] }) : v.route;
  const label = typeof v.label === 'function' ? v.label({}) : v.label;
  return { key: k, label, route: v.href ? { href: true } : route, res: v.href ? null : resolveOf(route), href: !!v.href };
});
const BARE = { id: 'e', name: 'x', type: 'Watch Party', createdAt: '2026-11-01', date: '', guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [] };
const essentialRows = (() => { try { const pp = deriveEventPhaseProgress(BARE, new Date('2026-12-13T10:00:00')); return (pp.essentials || pp.cues || pp.items || []).map((c) => ({ id: c.id || c.key, label: c.label, route: c.route })).filter((c) => c.route); } catch (e) { return []; } })();
const HELP = [['Set the date', { tab: 'Event Details', focusField: 'event-date' }], ['Add the location', { tab: 'Event Details', focusField: 'event-venue' }], ['Set the guest count', { tab: 'Guests', focusField: 'guests-entry' }], ['Set a budget', { tab: 'Budget', focusField: 'budget' }]];

const cell = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const table = () => {
  const out = [];
  const uniq = (rows, key) => { const seen = new Set(); return rows.filter((r) => { const k = key(r); if (seen.has(k)) return false; seen.add(k); return true; }); };
  out.push(`Counts (by script): **${literalRows.length + dynamicRows.length}** route literals naming a focusField (${new Set(literals.map((l) => l.ff)).size} distinct), **${stepRows.length}** step-vocabulary CTAs, **${essentialRows.length}** essentials on a bare plan, **${HELP.length}** Help-sheet foundations.`);
  out.push('');
  out.push('### A. Help sheet foundations ("Feeling stuck?")');
  out.push('| CTA | Lives in | Route | Lands (resolveRoute) | Expected landing element |', '|---|---|---|---|---|');
  for (const [label, route] of HELP) out.push(`| ${label} | HostShellV2.jsx help sheet | \`${cell(JSON.stringify(route))}\` | ${landingOf(resolveOf(route))} | ${elementOf(resolveOf(route))} |`);
  out.push('', '### B. Step vocabulary (Next step hero, checklist rows, Up next, Then in order): src/lib/stepTarget.js');
  out.push('| Target key | CTA label | Route | Lands (resolveRoute) | Expected landing element |', '|---|---|---|---|---|');
  for (const r of stepRows) out.push(`| ${r.key} | ${cell(r.label)} | ${r.href ? 'external link' : '`' + cell(JSON.stringify(r.route)) + '`'} | ${r.href ? 'new tab' : landingOf(r.res)} | ${r.href ? 'n/a (opens a page)' : elementOf(r.res)} |`);
  out.push('', '### C. Essentials raised on a bare plan: src/lib/phaseProgress.js');
  out.push('| Essential | Label | Route | Lands (resolveRoute) | Expected landing element |', '|---|---|---|---|---|');
  for (const r of essentialRows) out.push(`| ${r.id} | ${cell(r.label)} | \`${cell(JSON.stringify(r.route))}\` | ${landingOf(resolveOf(r.route))} | ${elementOf(resolveOf(r.route))} |`);
  out.push('', '### D. Every route literal in source (distinct focusField, with first site and count)');
  out.push('| focusField | Sites | First site | Label there | Lands (resolveRoute) | Expected landing element |', '|---|---|---|---|---|---|');
  const by = new Map(); for (const r of literalRows) { const a = by.get(r.ff) || []; a.push(r); by.set(r.ff, a); }
  for (const [ff, a] of [...by.entries()].sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0]))) out.push(`| \`${ff}\` | ${a.length} | ${a[0].file}:${a[0].line} | ${cell(a.find((x) => x.label) ? a.find((x) => x.label).label : '')} | ${landingOf(a[0].res, a[0])} | ${a[0].anchor ? '`#' + a[0].ff + '`' : elementOf(a[0].res)} |`);
  out.push('', '### E. Template routes (focusField built at run time)');
  out.push('| Template | Site |', '|---|---|');
  for (const r of uniq(dynamicRows, (x) => x.ff)) out.push(`| \`${cell(r.ff)}\` | ${r.file}:${r.line} |`);
  const per = ALL_PLAYBOOKS.map((pb) => { const ls = (pb.tasks || []).map((t) => String((t && (t.label || t.task || t.title)) || '')).filter(Boolean); return { type: pb.type, n: ls.length, raw: ls.filter((l) => l.length > 90).length, hero: ls.filter((l) => (heroRecord({ title: l.replace(/\.+$/, '') + '.' }, 'Catch up on this step.') || '').length > 90).length }; }).filter((x) => x.raw);
  out.push('', '### F. Step labels over 90 characters, and what the hero headline shows for them (heroRecord, src/lib/heroAsk.js)');
  out.push(`${per.reduce((a, x) => a + x.n, 0)} playbook steps; **${per.reduce((a, x) => a + x.raw, 0)}** have a label over 90 characters (the paragraph the hero used to print whole); after the shared fix **${per.reduce((a, x) => a + x.hero, 0)}** headlines still run over 90 (test/everyHeroTitleIsShort.test.mjs guards it).`, '');
  out.push('| Playbook | Steps | Labels over 90 | Hero headline over 90 after the fix |', '|---|---|---|---|');
  for (const x of per.sort((a, b) => b.raw - a.raw)) out.push(`| ${x.type} | ${x.n} | ${x.raw} | ${x.hero} |`);
  return out.join('\n');
};
const BEGIN = '<!-- BEGIN GENERATED INVENTORY -->', END = '<!-- END GENERATED INVENTORY -->';

test('every route in the inventory resolves to a landing (none goes nowhere)', () => {
  const dead = [...literalRows.filter((r) => !r.anchor && !r.legacy && !r.eventRoute).map((r) => [r.file + ':' + r.line, r.ff, r.res]), ...stepRows.filter((r) => !r.href).map((r) => ['stepTarget:' + r.key, r.key, r.res]), ...HELP.map(([l, r]) => ['help:' + l, l, resolveOf(r)])].filter(([, , res]) => !res);
  expect(dead.map((d) => d.slice(0, 2).join(' '))).toEqual([]);
});
test('the inventory finds the routes (a scan that finds nothing is not a pass)', () => {
  expect(literals.length).toBeGreaterThan(150);
  expect(stepRows.length).toBeGreaterThan(40);
});
test('the sweep doc carries the current inventory (FIELD_JUMP_WRITE=1 rewrites it)', () => {
  const block = `${BEGIN}\n${table()}\n${END}`;
  const cur = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : '';
  const i = cur.indexOf(BEGIN), j = cur.indexOf(END);
  if (process.env.FIELD_JUMP_WRITE) {
    const next = i >= 0 && j > i ? cur.slice(0, i) + block + cur.slice(j + END.length) : (cur || '# Field-jump sweep\n\n') + '\n' + block + '\n';
    fs.writeFileSync(DOC, next); return;
  }
  expect(i).toBeGreaterThanOrEqual(0);
  expect(cur.slice(i, j + END.length)).toBe(block);
});
