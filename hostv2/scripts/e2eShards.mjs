#!/usr/bin/env node
// ─── THE E2E SHARD SPLIT, BY RECORDED DURATION (12/24/2026) ─────────────────────────────────────────────────────────────────
// `playwright test --shard=N/36` cuts by TEST COUNT, not time. MEASURED from node_modules/playwright (1.65.2, runner/index.js,
// createTestGroups + filterForShard): the tests become GROUPS in config order (a group is one project x one file, because the config has
// no fullyParallel); each group counts as the number of its non-skipped tests; the shards take equal-sized CONTIGUOUS runs of that
// count (shard k: positions [from, to)), and a group goes whole to the shard that holds its first position. So 36 shards get ~equal
// test counts and wildly unequal minutes (run 51576513536: shards 25 and 24 took 66.5 and 65.7 min, the mean was 30.7, the fastest 18.3).
//
// THE REPLACEMENT keeps Playwright's own filter and changes only which tests it is handed: `--test-list <file>` (a native flag, 1.65.2).
// The list is built here, per shard, from (a) the live `playwright test --list` enumeration and (b) test/e2eDurations.json, so
//   - every test the enumeration finds lands in exactly one shard, whether or not the table knows it (a new test costs the table's
//     median test, DEFAULT in the table, until the next refresh), and
//   - the 7 projects, the config, workers, retries, the blob reporter and the verdict job are all untouched.
// Units: a (project x file) group goes whole to one shard, EXCEPT a group over SPLIT_MIN_MS whose file has no serial/beforeAll
// coupling, which is cut per test (its tests are independent: one fresh context each). Units are dealt by LPT (largest first, to the
// emptiest shard; ties by key) so the plan is the same in every one of the 36 jobs.
//
//   node scripts/e2eShards.mjs write <current> <total> <out.txt>   the test-list for one shard (what CI runs)
//   node scripts/e2eShards.mjs check [<total>]                     enumerate every shard; assert every test once; print minutes
//   node scripts/e2eShards.mjs count                               how many tests the suite enumerates (the verdict's --tests=N)
//   node scripts/e2eShards.mjs refresh <blobs-dir | merged.json>   regenerate test/e2eDurations.json from a run
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
export const TABLE = path.join(ROOT, 'test', 'e2eDurations.json');
export const FULL = 36;
// A group above this is cut per test (when its file allows it). 6 test-minutes: the mean shard carries ~56, so anything that
// can hold a tenth of a shard on its own is what makes the LPT deal lumpy.
export const SPLIT_MIN_MS = 6 * 60_000;
// The bound the ratchet holds: no shard's planned minutes more than this far over the mean. LPT with units this small lands
// within ~2%; 10% is what two runs of the SAME shard differ by on their own (shard 4: 25.9 vs 29.5 min), so a tighter bound
// would be precision the CI machines do not have, and the OLD partition (2.2x the mean) fails this by a mile.
export const MAX_OVER_MEAN = 0.10;
// Playwright's `workers` in CI (playwright.config.mjs: process.env.CI ? 2 : 4), for the wall estimate only.
export const CI_WORKERS = 2;
// The tail refinement (buildPlan): at most this many moves, none taking a shard over this far above the mean minutes.
export const REFINE_MOVES = 300;
export const REFINE_CAP = 0.05;
const SEP = '›';
// Files whose tests share state across the file; never cut. (A text scan, at plan time, so it is never stale.)
// Any mention of beforeAll/afterAll (destructured, aliased, `it.beforeAll`), serial/configure, or a TOP-LEVEL (column 0) let/var: state a
// later test may read. KNOWN LIMIT: a `let` indented inside a describe callback is not seen (indented lets inside test bodies are
// everywhere, so scanning them would keep nearly every file whole); such a file would be cut across shards if it is over SPLIT_MIN_MS.
const COUPLED = /describe\.serial|mode:\s*['"]serial['"]|describe\.configure|\b(beforeAll|afterAll)\b|^(let|var)\s/m;
export const isCoupledText = (txt) => COUPLED.test(txt);

export const readTable = (file = TABLE) => JSON.parse(fs.readFileSync(file, 'utf8'));

// ── enumerate: the --list JSON -> [{ file, project, titlePath, order }] in Playwright's own order ──────────────────────────
export function testsFromReport(report) {
  const out = [];
  const walk = (suite, titles, file) => {
    for (const sp of suite.specs || []) for (const t of sp.tests || [])
      out.push({ file: sp.file || file, project: t.projectName, titlePath: [...titles, sp.title], skipped: t.expectedStatus === 'skipped', results: t.results || [] });
    for (const c of suite.suites || []) walk(c, c.title && c.title !== c.file ? [...titles, c.title] : titles, c.file || file);
  };
  for (const s of report.suites || []) walk(s, [], s.file);
  // Playwright's groups run PROJECT-major (config project order), then by file: that is the order a shard's queue sees them.
  const projects = (report.config?.projects || []).map((p) => p.name);
  const pi = (n) => { const i = projects.indexOf(n); return i < 0 ? projects.length : i; };
  const fi = new Map(); for (const t of out) if (!fi.has(t.file)) fi.set(t.file, fi.size);
  out.forEach((t, i) => { t.seq = i; });
  out.sort((a, b) => pi(a.project) - pi(b.project) || fi.get(a.file) - fi.get(b.file) || a.seq - b.seq);
  return out.map((t, order) => ({ ...t, order }));
}

export function enumerate() {
  const r = spawnSync(path.join(ROOT, 'node_modules/.bin/playwright'), ['test', '--list', '--reporter=json'], { cwd: ROOT, maxBuffer: 1 << 30, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`playwright test --list failed (${r.status}): ${String(r.stderr).slice(0, 2000)}`);
  return testsFromReport(JSON.parse(r.stdout));
}

// ── weights ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const groupKey = (t) => `${t.file}|${t.project}`;
const testKey = (t) => `${groupKey(t)}|${t.titlePath.join(` ${SEP} `)}`;

export function buildPlan({ tests, table, total = FULL, readFile = (f) => fs.readFileSync(path.join(ROOT, 'e2e', f), 'utf8') }) {
  const defaultMs = table.defaultTestMs ?? 0;
  const groups = new Map();
  for (const t of tests) { const k = groupKey(t); if (!groups.has(k)) groups.set(k, { k, file: t.file, project: t.project, order: t.order, tests: [] }); groups.get(k).tests.push(t); }
  const coupled = new Map();
  const isCoupled = (file) => { if (!coupled.has(file)) { let txt = ''; try { txt = readFile(file); } catch { /* unreadable: never cut it */ txt = 'beforeAll'; } coupled.set(file, isCoupledText(txt)); } return coupled.get(file); };
  const units = [];
  for (const g of groups.values()) {
    const rec = table.groups?.[g.file]?.[g.project];
    const perTest = rec && rec.n ? rec.ms / rec.n : defaultMs;
    const groupMs = rec ? perTest * g.tests.length : defaultMs * g.tests.length;
    const titlesOk = g.tests.every((t) => t.titlePath.every((s) => s === s.trim() && !/[\n\r›]/.test(s)));
    if (groupMs > SPLIT_MIN_MS && titlesOk && !isCoupled(g.file)) {
      const byTitle = new Map();
      for (const t of g.tests) { const id = t.titlePath.join(` ${SEP} `); if (!byTitle.has(id)) byTitle.set(id, { id, t, n: 0, keys: [] }); const u = byTitle.get(id); u.n++; u.keys.push(testKey(t)); }
      for (const u of byTitle.values()) {
        const ms = table.tests?.[testKey(u.t)];
        units.push({ key: `${g.k}|${u.id}`, line: `[${g.project}] ${SEP} ${g.file} ${SEP} ${u.id}`, ms: (ms ?? defaultMs) * (ms === undefined ? u.n : 1), n: u.n, keys: u.keys, order: g.order });
      }
    } else units.push({ key: g.k, line: `[${g.project}] ${SEP} ${g.file}`, ms: groupMs, n: g.tests.length, keys: g.tests.map(testKey), order: g.order });
  }
  // LPT: largest first, to the emptiest shard; every tie broken by key, so all 36 jobs compute the same plan.
  const sorted = [...units].sort((a, b) => b.ms - a.ms || (a.key < b.key ? -1 : 1));
  const shards = Array.from({ length: total }, () => ({ ms: 0, units: [] }));
  for (const u of sorted) { let m = shards[0]; for (const s of shards) if (s.ms < m.ms) m = s; m.units.push(u); m.ms += u.ms; }
  for (const s of shards) s.units.sort((a, b) => a.order - b.order);
  // LPT balances minutes, not the TAIL: a shard's units run in Playwright's fixed order on `workers` workers, so one big unit late in
  // the order (a desktop group) leaves a worker idle at the end. So move units off the shard with the longest simulated wall onto the
  // shard where it lands best, while no shard's minutes pass REFINE_CAP over the mean. Same inputs, same moves, in every job.
  const mean = shards.reduce((a, s) => a + s.ms, 0) / total;
  const wall = (s) => wallMs(s.units);
  const byOrder = (a, b) => a.order - b.order || (a.key < b.key ? -1 : 1);
  for (let it = 0; it < REFINE_MOVES; it++) {
    const walls = shards.map(wall);
    const w = walls.indexOf(Math.max(...walls)); const W = shards[w];
    let best = null;
    for (const u of [...W.units].sort((a, b) => b.ms - a.ms).slice(0, 40)) {
      const rest = W.units.filter((x) => x !== u);
      const wRest = wallMs(rest);
      for (let j = 0; j < total; j++) {
        if (j === w || shards[j].ms + u.ms > mean * (1 + REFINE_CAP)) continue;
        const into = [...shards[j].units, u].sort(byOrder);
        const worst = Math.max(wRest, wallMs(into));
        if (worst < walls[w] - 1 && (!best || worst < best.worst)) best = { u, j, rest, into, worst };
      }
    }
    if (!best) break;
    W.units = best.rest; W.ms -= best.u.ms; shards[best.j].units = best.into; shards[best.j].ms += best.u.ms;
  }
  return { total, shards, units: units.length };
}

// The test keys a shard is planned to run (what `problems` takes as one list).
export const keysOf = (plan, current) => plan.shards[current - 1].units.flatMap((u) => u.keys);

export const listFor = (plan, current) => plan.shards[current - 1].units.map((u) => u.line).join('\n') + '\n';

// The wall a shard would take: its units fed in Playwright's own order to `workers` workers, each unit to the first free one.
export function wallMs(units, workers = CI_WORKERS) {
  const free = Array.from({ length: workers }, () => 0);
  for (const u of units) { let i = 0; for (let j = 1; j < workers; j++) if (free[j] < free[i]) i = j; free[i] += u.ms; }
  return Math.max(...free);
}

// ── the same partition Playwright's --shard makes (filterForShard + createTestGroups, 1.65.2), for the old-vs-new comparison ──
// CHECKED against run 51576513536 (same head, a0816dd12): this model puts the same (file x project) groups in the same shard as CI did for
// shards 1-22 (100%), but NOT for the desktop shards 23-31 (0-66%), which realign at 32-36; the cause was not found. Use it as a model of
// the old split's SHAPE (equal counts, lumpy minutes), never as the old plan's exact minutes: those are the measured ones.
export function legacyPartition(tests, total = FULL) {
  const groups = new Map();
  for (const t of tests) { const k = groupKey(t); if (!groups.has(k)) groups.set(k, { k, tests: [] }); groups.get(k).tests.push(t); }
  const list = [...groups.values()];
  const active = list.map((g) => g.tests.filter((t) => !t.skipped).length);
  const sizes = active.some(Boolean) ? active : list.map((g) => g.tests.length);
  const shardable = sizes.reduce((a, b) => a + b, 0);
  const per = Array.from({ length: total }, () => Math.floor(shardable / total));
  for (let i = 0; i < shardable - per.reduce((a, b) => a + b, 0); i++) per[i % total]++;
  const out = Array.from({ length: total }, () => []);
  let current = 0, s = 0, end = per[0];
  list.forEach((g, i) => {
    const pos = sizes[i] ? current : Math.max(current - 1, 0);
    while (s < total - 1 && pos >= end) { s++; end += per[s]; }
    out[s].push(g.k);
    current += sizes[i];
  });
  return out;
}

// ── the checks the ratchet and `check` share ─────────────────────────────────────────────────────────────────────────────────
// `lists[i]` = the set of `file|project|title` keys shard i+1 would run. HARD problems only (a test in no shard, in two, or planned but
// not enumerated); [] means sound. Balance is a WARNING (balanceWarnings), so a table refresh or fixed reds can never red the Fast checks.
export function problems({ tests, lists }) {
  const out = [];
  const seen = new Map();
  lists.forEach((l, i) => { for (const k of l) { if (seen.has(k)) out.push(`duplicate: ${k} is in shard ${seen.get(k)} and shard ${i + 1}`); else seen.set(k, i + 1); } });
  const all = new Set(tests.map(testKey));
  for (const k of all) if (!seen.has(k)) out.push(`missing: ${k} is in no shard`);
  for (const k of seen.keys()) if (!all.has(k)) out.push(`phantom: ${k} is planned but not enumerated`);
  lists.forEach((l, i) => { if (!l.length) out.push(`empty: shard ${i + 1} has no tests (it would pass green and upload a blob)`); });
  return out;
}
export function balanceWarnings({ shardMs, maxOver = MAX_OVER_MEAN }) {
  const out = [];
  const mean = shardMs.reduce((a, b) => a + b, 0) / shardMs.length;
  shardMs.forEach((m, i) => { if (m > mean * (1 + maxOver)) out.push(`skew: shard ${i + 1} plans ${(m / 60000).toFixed(1)} min, ${(((m / mean) - 1) * 100).toFixed(0)}% over the mean ${(mean / 60000).toFixed(1)}`); });
  return out;
}
// Emit each balance warning (console.warn; a GitHub annotation when it runs in CI). Returns them.
export function warnBalance(args, warn = console.warn) {
  const w = balanceWarnings(args);
  for (const m of w) warn(`${process.env.GITHUB_ACTIONS ? '::warning::' : 'warning: '}e2e shard plan ${m}; refresh test/e2eDurations.json (hostv2/e2e/README-shards.md)`);
  return w;
}
// How many tests the merged report holds (each test once, however many attempts it had).
export const countTests = (tests) => tests.length;

// ── refresh: merged JSON report -> test/e2eDurations.json ───────────────────────────────────────────────────────────────────
export function tableFromReport(report, source) {
  const ts = testsFromReport(report);
  const groups = {}, per = {};
  for (const t of ts) {
    const ms = t.results.reduce((a, r) => a + (r.duration || 0), 0);
    const g = ((groups[t.file] ||= {})[t.project] ||= { n: 0, ms: 0 }); g.n++; g.ms += ms;
    (per[`${groupKey(t)}|${t.titlePath.join(` ${SEP} `)}`] ||= { ms: 0, g: g }).ms += ms;
  }
  const tests = {};
  for (const [k, v] of Object.entries(per)) if (v.g.ms > SPLIT_MIN_MS) tests[k] = Math.round(v.ms);
  const gs = Object.values(groups).flatMap((o) => Object.values(o)).filter((g) => g.ms > 0).map((g) => g.ms / g.n).sort((a, b) => a - b);
  const sortedGroups = {};
  for (const f of Object.keys(groups).sort()) { sortedGroups[f] = {}; for (const p of Object.keys(groups[f]).sort()) sortedGroups[f][p] = { n: groups[f][p].n, ms: Math.round(groups[f][p].ms) }; }
  return { source, defaultTestMs: Math.round(gs[Math.floor(gs.length / 2)] || 0), groups: sortedGroups, tests: Object.fromEntries(Object.entries(tests).sort(([a], [b]) => (a < b ? -1 : 1))) };
}

function main(argv) {
  const [cmd, ...a] = argv;
  if (cmd === 'write') {
    const [cur, tot, out] = a; const current = Number(cur), total = Number(tot);
    if (!(current >= 1 && current <= total && total >= 1) || !out) throw new Error('usage: write <current> <total> <out.txt>');
    const plan = buildPlan({ tests: enumerate(), table: readTable(), total });
    fs.writeFileSync(out, listFor(plan, current));
    const s = plan.shards[current - 1];
    if (!s.units.length) throw new Error(`shard ${current}/${total} has zero units: under --test-list an empty list is NOT "no tests found", it would run nothing and pass`);
    warnBalance({ shardMs: plan.shards.map((x) => x.ms) });
    console.log(`shard ${current}/${total}: ${s.units.length} units, planned ${(s.ms / 60000).toFixed(1)} test-min, est. wall ${(wallMs(s.units) / 60000).toFixed(1)} min -> ${out}`);
  } else if (cmd === 'check') {
    // GROUND TRUTH, not the planner's own bookkeeping: write each shard's list, hand it to Playwright's own `--test-list` filter with
    // --list (no browser, no server), and collect what PLAYWRIGHT says that shard would run. Then assert every enumerated test is
    // in exactly one. 36 x ~20 s.
    const total = Number(a[0] || FULL);
    const tests = enumerate(); const plan = buildPlan({ tests, table: readTable(), total });
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e2eshards-'));
    const lists = plan.shards.map((s, i) => {
      const f = path.join(tmp, `shard-${i + 1}.txt`); fs.writeFileSync(f, listFor(plan, i + 1));
      const r = spawnSync(path.join(ROOT, 'node_modules/.bin/playwright'), ['test', '--list', '--reporter=json', '--test-list', f], { cwd: ROOT, maxBuffer: 1 << 30, encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`--list --test-list failed for shard ${i + 1}: ${String(r.stderr).slice(0, 1000)}`);
      return testsFromReport(JSON.parse(r.stdout)).map(testKey);
    });
    const bad = problems({ tests, lists });
    warnBalance({ shardMs: plan.shards.map((s) => s.ms) });
    plan.shards.forEach((s, i) => console.log(`shard ${i + 1}: ${lists[i].length} tests, planned ${(s.ms / 60000).toFixed(1)} test-min, est. wall ${(wallMs(s.units) / 60000).toFixed(1)} min`));
    console.log(`${tests.length} tests enumerated, ${lists.reduce((x, l) => x + l.length, 0)} planned by Playwright's own filter across ${total} shards`);
    if (bad.length) { console.error(bad.slice(0, 40).join('\n')); process.exit(1); }
    console.log('OK: every test is in exactly one shard');
  } else if (cmd === 'count') {
    console.log(String(enumerate().length)); // the number the verdict job holds the merged report to (e2eVerdict.mjs --tests=N)
  } else if (cmd === 'refresh') {
    const [src, label] = a; if (!src) throw new Error('usage: refresh <blobs-dir | merged.json> [label, e.g. the CI run id]');
    let text;
    if (fs.statSync(src).isDirectory()) {
      const r = spawnSync(path.join(ROOT, 'node_modules/.bin/playwright'), ['merge-reports', '--reporter=json', path.resolve(src)], { cwd: ROOT, maxBuffer: 1 << 30, encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`merge-reports failed: ${String(r.stderr).slice(0, 2000)}`);
      text = r.stdout;
    } else text = fs.readFileSync(src, 'utf8');
    const table = tableFromReport(JSON.parse(text), label || path.basename(src));
    fs.writeFileSync(TABLE, JSON.stringify(table) + '\n');
    console.log(`wrote ${TABLE}: ${Object.keys(table.groups).length} files, ${Object.keys(table.tests).length} per-test rows, defaultTestMs ${table.defaultTestMs}`);
  } else throw new Error('usage: e2eShards.mjs write|check|refresh');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
}
