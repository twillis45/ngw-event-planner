#!/usr/bin/env node
// ─── CACHED CLEAN-PREVIEW BASELINE (12/15/2026) ──────────────────────────────
// Every scorer and builder re-ran plain preview to learn which tests already
// fail. This records that once per (commit SHA, spec list) and lets a result be
// compared against it. A stale answer is worse than none (it hides a regression),
// so: the key includes the exact SHA and the sorted spec list; a SHA that is not
// origin/neu-preview's tip is announced loudly and its cache is refused unless
// --allow-stale (then with the commit distance); the entry stores the build hash
// and Playwright version; the baseline is run TWICE and a name failing in one run
// only is "flaky", which compare reports as UNKNOWN, never as a known failure.
// `compare` exits 1 when there are NEW failures, 2 on a refusal or missing cache.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DIR = '/private/tmp/claude-501/s/510490168880/scratchpad/baseline-cache';
export const TIP_REF = () => process.env.BASELINE_TIP_REF || 'origin/neu-preview';

// ── pure pieces (unit-tested) ────────────────────────────────────────────────
export const normSpec = (s) => s.replace(/^\.\//, '').replace(/^(?:hostv2\/)?e2e\//, '');
export const specsHash = (specs) => crypto.createHash('sha256').update([...new Set(specs.map(normSpec))].sort().join('\n')).digest('hex').slice(0, 12);
export const cacheKey = (sha, specs) => `${sha}-${specsHash(specs)}`;

// Playwright JSON report -> [{ name, file, line, title, project, failed, outcome }]
export function parseResults(report) {
  const out = [];
  const walk = (suite, titles) => {
    const here = suite.title && !/\.(m?[jt]s)$/.test(suite.title) ? [...titles, suite.title] : titles;
    for (const sp of suite.specs || []) {
      for (const t of sp.tests || []) {
        const file = normSpec(sp.file || suite.file || '');
        const title = [...here, sp.title].join(' > ');
        out.push({ name: `${file}:${sp.line} ${title} [${t.projectName}]`, file, line: sp.line, title, project: t.projectName,
          outcome: t.status, failed: t.status === 'unexpected' });
      }
    }
    for (const s of suite.suites || []) walk(s, here);
  };
  for (const s of report.suites || []) walk(s, []);
  return out;
}
export const specsIn = (rows) => [...new Set(rows.map((r) => r.file))];

// runs: array of parseResults() rows, one per baseline run. -> { failing, flaky }
export function classify(runs) {
  const n = runs.length; const fails = new Map(); const meta = new Map();
  for (const rows of runs) for (const r of rows) { meta.set(r.name, r); if (r.failed) fails.set(r.name, (fails.get(r.name) || 0) + 1); }
  const pick = (cond) => [...fails].filter(([, c]) => cond(c)).map(([name, c]) => {
    const r = meta.get(name); return { name, file: r.file, line: r.line, title: r.title, project: r.project, failedRuns: c, of: n };
  }).sort((a, b) => a.name.localeCompare(b.name));
  return { failing: pick((c) => c === n), flaky: pick((c) => c < n) };
}

// entry: a cache entry; rows: parseResults() of the result under test.
export function compareToBaseline(entry, rows) {
  const failing = new Set(entry.failing.map((f) => f.name)); const flaky = new Set(entry.flaky.map((f) => f.name));
  const projects = new Set(entry.projects);
  const seen = new Map(rows.map((r) => [r.name, r]));
  const res = { new: [], unknown: [], unchanged: [], fixed: [], uncovered: [] };
  for (const r of rows) {
    if (!r.failed) continue;
    if (!projects.has(r.project)) res.uncovered.push(r.name);
    else if (failing.has(r.name)) res.unchanged.push(r.name);
    else if (flaky.has(r.name)) res.unknown.push(r.name);
    else res.new.push(r.name);
  }
  for (const f of failing) { const r = seen.get(f); if (r && !r.failed && r.outcome !== 'skipped') res.fixed.push(f); }
  for (const k of Object.keys(res)) res[k].sort();
  return res;
}

export function renderCompare(res, entry, notes = []) {
  const L = [...notes];
  const sec = (title, names, hint) => { L.push(`${title} (${names.length})${hint ? ' ' + hint : ''}`); names.forEach((n) => L.push(`  ${n}`)); };
  L.push(`baseline ${entry.sha.slice(0, 9)} specs ${entry.specsHash} build ${entry.buildHash || 'unrecorded'} playwright ${entry.playwrightVersion} runs ${entry.runs}`);
  sec('NEW failures', res.new, '<- not failing on the baseline: regressions until shown otherwise');
  sec('UNKNOWN (flaky on the baseline, failed here)', res.unknown, '<- baseline failed some runs only; neither known-failing nor new, look at it');
  sec('UNCOVERED (project the baseline did not run)', res.uncovered, '<- no baseline for these; counted as a failure of the compare');
  sec('FIXED vs baseline', res.fixed);
  sec('UNCHANGED (failing on the baseline too)', res.unchanged);
  return L.join('\n');
}

// ── git ──────────────────────────────────────────────────────────────────────
const repoDir = () => process.env.BASELINE_REPO || path.join(HERE, '..', '..');
const git = (...a) => execFileSync('git', a, { cwd: repoDir(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
export const tipSha = () => git('rev-parse', TIP_REF());
export const fullSha = (s) => git('rev-parse', '--verify', `${s}^{commit}`);
export const distance = (from, to) => Number(git('rev-list', '--count', `${from}..${to}`));
export const cacheDir = () => process.env.BASELINE_DIR || DEFAULT_DIR;
const entryPath = (sha, specs) => path.join(cacheDir(), `${cacheKey(sha, specs)}.json`);

// Returns { entry, notes } or throws Refusal. The ONLY place a cache is chosen.
export class Refusal extends Error {}
export function findEntry({ sha, specs, tip, allowStale }) {
  const notes = [];
  const wanted = sha || tip;
  if (wanted !== tip) {
    const behind = distance(wanted, tip); const ahead = distance(tip, wanted);
    notes.push(`!! ${wanted.slice(0, 9)} is NOT ${TIP_REF()}'s tip (${tip.slice(0, 9)}); the tip is ${behind} commit(s) ahead of it`
      + (ahead ? ` and it is ${ahead} commit(s) ahead of the tip (not on ${TIP_REF()})` : '') + '.');
    if (!allowStale) throw new Refusal(`${notes[0]}\nRefusing to use a baseline from another SHA. Run \`baseline.sh run\` at the tip, or pass --allow-stale to use this one anyway.`);
    notes.push(`!! --allow-stale: using a baseline ${behind} commit(s) behind the tip (${ahead} ahead). A failure fixed or introduced in those commits is not reflected.`);
  }
  const p = entryPath(wanted, specs);
  if (!fs.existsSync(p)) {
    const others = fs.existsSync(cacheDir()) ? fs.readdirSync(cacheDir()).filter((f) => f.endsWith(`-${specsHash(specs)}.json`)) : [];
    throw new Refusal(`No baseline cached for ${wanted.slice(0, 9)} and this spec list (key ${cacheKey(wanted, specs)}).`
      + (others.length ? `\nBaselines exist for other SHAs (${others.map((f) => f.slice(0, 9)).join(', ')}); they are NOT reused. Run \`baseline.sh run <specs>\` at ${wanted.slice(0, 9)}.`
        : '\nRun `baseline.sh run <specs>` first.'));
  }
  const entry = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (entry.sha !== wanted || entry.specsHash !== specsHash(specs)) throw new Refusal(`Cache entry ${p} does not match its own key (sha ${entry.sha}, specs ${entry.specsHash}); delete it and re-run.`);
  return { entry, notes };
}

// ── CLI ──────────────────────────────────────────────────────────────────────
function flag(args, name) { const i = args.indexOf(name); if (i < 0) return undefined; return args.splice(i, 2)[1]; }
function bool(args, name) { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; }

function cmdCompare(args) {
  const sha = flag(args, '--sha'); const allowStale = bool(args, '--allow-stale'); const file = args[0];
  if (!file) { console.error('usage: baseline.sh compare <results.json> [--sha <sha>] [--allow-stale]'); return 2; }
  const rows = parseResults(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (!rows.length) { console.error('compare: the results file holds no tests (a run with no tests did not run); nothing to compare.'); return 2; }
  const tip = tipSha();
  let found;
  try { found = findEntry({ sha: sha ? fullSha(sha) : undefined, specs: specsIn(rows), tip, allowStale }); }
  catch (e) { if (e instanceof Refusal) { console.error(e.message); return 2; } throw e; }
  const res = compareToBaseline(found.entry, rows);
  console.log(renderCompare(res, found.entry, found.notes));
  return res.new.length || res.uncovered.length ? 1 : 0;
}

const loadOf = () => os.loadavg()[0];
function waitForLoad() {
  const max = Number(process.env.BASELINE_MAXLOAD || 8);
  while (loadOf() >= max) { console.error(`[baseline] load ${loadOf().toFixed(1)} >= ${max}; waiting 20s before building`); spawnSync('sleep', ['20']); }
}
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { stdio: 'inherit', ...opts });

function cmdRun(args) {
  const shaArg = flag(args, '--sha'); const projects = (flag(args, '--project') || 'desktop').split(',');
  const specs = args; if (!specs.length) { console.error('usage: baseline.sh run <spec files...> [--sha <sha>] [--project desktop,mobile]'); return 2; }
  if (!process.env.BASELINE_NO_FETCH) { try { git('fetch', 'origin', TIP_REF().replace(/^origin\//, '')); } catch { console.error('[baseline] fetch failed; using the local ref'); } }
  const tip = tipSha(); const sha = shaArg ? fullSha(shaArg) : tip;
  if (sha !== tip) console.error(`!! ${sha.slice(0, 9)} is NOT ${TIP_REF()}'s tip (${tip.slice(0, 9)}); it is ${distance(sha, tip)} commit(s) behind. The baseline is recorded for that exact SHA and compare will refuse it unless --allow-stale.`);
  const dir = cacheDir(); fs.mkdirSync(dir, { recursive: true });
  const wt = path.join(dir, 'wt', sha.slice(0, 9));
  if (!fs.existsSync(wt)) { fs.mkdirSync(path.dirname(wt), { recursive: true }); git('worktree', 'add', '--detach', wt, sha); }
  const top = path.resolve(repoDir()); for (const rel of ['node_modules', 'hostv2/node_modules']) {
    const dst = path.join(wt, rel); const src = path.join(top, rel); if (!fs.existsSync(dst) && fs.existsSync(src)) fs.symlinkSync(fs.realpathSync(src), dst);
  }
  const hv2 = path.join(wt, 'hostv2'); const slot = path.join(HERE, 'pwslot.sh');
  waitForLoad();
  const build = sh(slot, ['env', 'AUTH_BYPASS=false', 'npm', 'run', 'e2e:build'], { cwd: hv2 });
  if (build.status !== 0) { console.error('[baseline] build failed; nothing recorded'); return 1; }
  const assets = fs.readdirSync(path.join(hv2, 'dist', 'assets')).filter((f) => /^index-.*\.js$/.test(f));
  const buildHash = assets.length ? crypto.createHash('sha256').update(assets.sort().join(',')).digest('hex').slice(0, 12) + ':' + assets[0] : null;
  const pwVersion = execFileSync('npx', ['playwright', '--version'], { cwd: hv2, encoding: 'utf8' }).trim().replace(/^Version /, '');
  const runs = [];
  for (let i = 1; i <= 2; i++) {
    waitForLoad();
    const out = path.join(dir, `.run-${sha.slice(0, 9)}-${i}.json`); fs.rmSync(out, { force: true });
    sh(slot, ['npx', 'playwright', 'test', ...specs, ...projects.map((p) => `--project=${p}`), '--retries=0', '--reporter=json'],
      { cwd: hv2, env: { ...process.env, PWSLOTS: process.env.PWSLOTS || '2', PWWORKERS: process.env.PWWORKERS || '2', PLAYWRIGHT_JSON_OUTPUT_NAME: out }, stdio: ['inherit', 'ignore', 'inherit'] });
    if (!fs.existsSync(out)) { console.error(`[baseline] run ${i} wrote no report; it did not run. Nothing recorded.`); return 1; }
    const rows = parseResults(JSON.parse(fs.readFileSync(out, 'utf8')));
    if (!rows.length) { const errs = (JSON.parse(fs.readFileSync(out, 'utf8')).errors || []).map((e) => e.message.split('\n')[0]).join('; '); console.error(`[baseline] run ${i} found no tests (${errs || 'no error in the report'}); nothing recorded.`); return 1; }
    runs.push(rows);
  }
  const { failing, flaky } = classify(runs);
  const entry = { sha, specsHash: specsHash(specs), specs: [...new Set(specs.map(normSpec))].sort(), projects, runs: 2, buildHash, playwrightVersion: pwVersion,
    tipAtRun: tip, createdAt: new Date().toISOString(), tests: runs[0].length, failing, flaky };
  fs.writeFileSync(entryPath(sha, specs), JSON.stringify(entry, null, 2) + '\n');
  console.log(`baseline ${sha.slice(0, 9)}: ${entry.tests} tests, ${failing.length} failing, ${flaky.length} flaky -> ${entryPath(sha, specs)}`);
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...rest] = process.argv.slice(2);
  const code = cmd === 'compare' ? cmdCompare(rest) : cmd === 'run' ? cmdRun(rest) : (console.error('usage: baseline.sh run|compare ...'), 2);
  process.exit(code);
}
