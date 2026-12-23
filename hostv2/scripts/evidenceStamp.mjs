#!/usr/bin/env node
// ─── THE EVIDENCE STAMP: the facts a review needs, written by a script instead of recalled by a builder (owner 12/23/2026) ───
// Runs the known-red gate ONCE on the current tree and writes <outdir>/STAMP.md: base, head, tree hash, status, node, tags, time,
// the gate's last line and exit code, each ratchet test file's result, the diff stat, and the tests that VANISHED or became SKIPPED
// against the base. The gate cannot say those two: results() drops skipped tests, and the gate never compares with the base.
// Facts only: no verdict words. The reviewer reads them; the script does not judge.
// usage: node scripts/evidenceStamp.mjs <base> <head> <outdir> [--base-report=<vitest.json>] [--ratchets=<name.test.mjs,...>]
//        run from anywhere inside the checkout; <head> must be the commit checked out (the stamp describes this tree).
//        The base run is a second vitest run in a temporary worktree at <base>; --base-report reuses a report you already have.
//        KNOWN_RED_TARGET narrows both runs (default: test), as it does for the gate itself.
// exit:  the gate's exit code (0 or 1) when the stamp was written | 2 could not stamp (bad revision, head is not the checkout, no report)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { results } from './checkKnownRed.mjs';

const HOSTV2 = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The ratchet files are ONE checked-in list, test/ratchetFiles.json (the nine the landing scripts run). Override with --ratchets=.
export const RATCHETS = JSON.parse(fs.readFileSync(path.join(HOSTV2, 'test', 'ratchetFiles.json'), 'utf8')).files;
const NOT_RUN = new Set(['skipped', 'pending', 'todo', 'disabled']);

// -> Map id -> 'failed' | 'passed' | 'notrun'. results() leaves skipped tests out; reading the same report with skipped counted
// as passed gives the full id set with results()'s own id format, so no second copy of the id rule exists here.
export function statuses(report) {
  const ran = results(report);
  const everything = results({ ...report, testResults: (report.testResults || []).map((f) => ({ ...f, assertionResults: (f.assertionResults || []).map((t) => (NOT_RUN.has(t.status) ? { ...t, status: 'passed' } : t)) })) });
  return new Map([...everything.keys()].map((id) => [id, ran.get(id) || 'notrun']));
}
// -> { vanished, skipped, newSkipped } sorted id lists
//   vanished:   ran (passed or failed) at the base, absent from the head report altogether
//   skipped:    ran at the base, present but not run at the head
//   newSkipped: not run at the head and absent from the base report
export function compareReports(baseReport, headReport) {
  const b = statuses(baseReport); const h = statuses(headReport);
  const ranAtBase = [...b].filter(([, s]) => s !== 'notrun').map(([id]) => id);
  return {
    vanished: ranAtBase.filter((id) => !h.has(id)).sort(),
    skipped: ranAtBase.filter((id) => h.get(id) === 'notrun').sort(),
    newSkipped: [...h].filter(([id, s]) => s === 'notrun' && !b.has(id)).map(([id]) => id).sort(),
  };
}
// A base report with no test in it makes every head test look new and "vanished 0" look true. -> a message, or '' when the report can be a base.
export function baseReportProblem(report) {
  let n = 0;
  try { n = statuses(report).size; } catch (e) { return `the base report holds no test (not a report: ${e.message})`; } // null, a number, a string
  return n ? '' : 'the base report holds no test';
}
// -> [{ name, status, passed, failed, skipped }] for each named file; status is the report's own file status, 'not in report' if absent
export function ratchetRows(report, names) {
  const all = statuses(report);
  return names.map((name) => {
    const f = (report.testResults || []).find((r) => String(r.name).replace(/\\/g, '/').endsWith('/' + name));
    const mine = [...all].filter(([id]) => id.includes(`/${name} > `));
    const n = (s) => mine.filter(([, v]) => v === s).length;
    return { name, status: f ? f.status : 'not in report', passed: n('passed'), failed: n('failed'), skipped: n('notrun') };
  });
}

const list = (a) => (a.length ? a.map((x) => `- ${x}`).join('\n') : 'none');
export function renderStamp(f) {
  return `# Evidence stamp

Facts only. Written by scripts/evidenceStamp.mjs; nothing here is a judgment.

## Identity
- base: ${f.base}
- head: ${f.head}
- tree hash (git rev-parse HEAD^{tree}): ${f.tree}
- git status --porcelain before the runs: ${f.statusBefore || 'empty'}
- git status --porcelain after the runs: ${f.statusAfter || 'empty'}
- machine: ${f.machine}
- node: ${f.node}
- git tag count: ${f.tags}
- time (TZ=America/New_York): ${f.time}

## Known-red gate (sh scripts/knownRedGate.sh, run once on this tree)
- exit code: ${f.gateExit}
- last line: ${f.gateLast}
- full log: ${f.gateLog}

## Ratchet vitest files (${f.ratchets.length}; pattern ${f.ratchetRule})
${f.ratchets.length ? f.ratchets.map((r) => `- ${r.name}: file status ${r.status}; passed ${r.passed}, failed ${r.failed}, skipped ${r.skipped}`).join('\n') : 'none'}

## git diff --stat ${f.base} ${f.head}
${f.diffStat || 'empty'}

## Against the base (${f.baseSource})
Tests that ran at the base and are absent from this tree's report (${f.cmp.vanished.length}):
${list(f.cmp.vanished)}

Tests that ran at the base and are skipped, pending or todo here (${f.cmp.skipped.length}):
${list(f.cmp.skipped)}

Tests skipped here that the base report does not contain (${f.cmp.newSkipped.length}):
${list(f.cmp.newSkipped)}
`;
}

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const opt = (k) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
  if (args.length !== 3) { console.error('usage: evidenceStamp.mjs <base> <head> <outdir> [--base-report=<vitest.json>] [--ratchets=<a.test.mjs,b.test.mjs>]'); return 2; }
  const [base, head, outdir] = args.map((a, i) => (i === 2 ? path.resolve(a) : a));
  const git = (...a) => { const r = run('git', ['-C', HOSTV2, ...a]); if (r.status !== 0) throw new Error(`git ${a.join(' ')}: ${r.stderr.trim()}`); return r.stdout.trimEnd(); };
  let top; let baseSha; let headSha; let subdir;
  try {
    top = git('rev-parse', '--show-toplevel'); subdir = path.relative(top, HOSTV2); baseSha = git('rev-parse', '--verify', `${base}^{commit}`); headSha = git('rev-parse', '--verify', `${head}^{commit}`);
    if (headSha !== git('rev-parse', 'HEAD')) throw new Error(`head ${headSha} is not the checked-out commit ${git('rev-parse', 'HEAD')}`);
  } catch (e) { console.error(`could not stamp: ${e.message}`); return 2; }
  // A --base-report that cannot be read is refused now, not after the gate's two minutes.
  let givenBase = null;
  if (opt('base-report')) {
    const given = path.resolve(opt('base-report'));
    // The cleanup below clears outdir; a base report kept there would be deleted before it is used.
    if (given === outdir || given.startsWith(outdir + path.sep)) { console.error(`could not stamp: --base-report ${given} is inside the outdir ${outdir}, which this run clears; keep it elsewhere`); return 2; }
    try { givenBase = JSON.parse(fs.readFileSync(given, 'utf8')); } catch (e) { console.error(`could not stamp: --base-report ${opt('base-report')}: ${e.message}`); return 2; }
    const bad = baseReportProblem(givenBase);
    if (bad) { console.error(`could not stamp: --base-report ${opt('base-report')}: ${bad}`); return 2; }
  }
  // An earlier run's gate/, base-vitest.json, log and STAMP.md must never stand in for this run's: delete them before anything runs.
  for (const stale of ['gate', 'base-vitest.json', 'knownRedGate.log', 'STAMP.md']) fs.rmSync(path.join(outdir, stale), { recursive: true, force: true });
  fs.mkdirSync(outdir, { recursive: true });
  const target = process.env.KNOWN_RED_TARGET || 'test';
  const statusBefore = git('status', '--porcelain');

  // 1. the gate, once, on this tree. KNOWN_RED_OUT keeps vitest.json.
  const gateOut = path.join(outdir, 'gate');
  const gate = run('sh', ['scripts/knownRedGate.sh'], { cwd: HOSTV2, env: { ...process.env, KNOWN_RED_OUT: gateOut } });
  const gateLog = path.join(outdir, 'knownRedGate.log');
  fs.writeFileSync(gateLog, gate.stdout + gate.stderr);
  const reportFile = path.join(gateOut, 'vitest.json');
  if (!fs.existsSync(reportFile) || !fs.statSync(reportFile).size) { console.error(`could not stamp: the gate wrote no ${reportFile} (see ${gateLog})`); return 2; }
  const headReport = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  // vitest writes an EMPTY report for a target that names no file, and the gate then says "ok": a report with no test file proves nothing.
  if (!(headReport.testResults || []).length) { console.error(`could not stamp: the gate's report ${reportFile} holds no test file (target: ${target})`); return 2; }

  // 2. the base report: given, or one more vitest run in a temporary worktree at the base
  let baseReport; let baseSource;
  if (opt('base-report')) { baseReport = givenBase; baseSource = `report given: ${path.resolve(opt('base-report'))}`; }
  else {
    const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-base-'));
    try {
      git('worktree', 'add', '--detach', wt, baseSha);
      for (const rel of ['', subdir]) { const link = path.join(wt, rel, 'node_modules'); if (!fs.existsSync(link)) fs.symlinkSync(path.join(top, rel, 'node_modules'), link); }
      const out = path.join(outdir, 'base-vitest.json');
      run('npx', ['vitest', 'run', ...target.split(/\s+/), '--reporter=json', `--outputFile=${out}`], { cwd: path.join(wt, subdir) });
      if (!fs.existsSync(out) || !fs.statSync(out).size) { console.error(`could not stamp: the base run wrote no report at ${out}`); return 2; }
      baseReport = JSON.parse(fs.readFileSync(out, 'utf8'));
      const bad = baseReportProblem(baseReport);
      if (bad) { console.error(`could not stamp: ${bad} (${out})`); return 2; }
      baseSource = `vitest run ${target} at ${baseSha}, report ${out}`;
    } finally { run('git', ['-C', top, 'worktree', 'remove', '--force', wt]); }
  }

  // 3. the facts
  const named = opt('ratchets') ? opt('ratchets').split(',').filter(Boolean)
    : RATCHETS;
  const gateLines = (gate.stdout + gate.stderr).trim().split('\n');
  const facts = {
    base: baseSha, head: headSha, tree: git('rev-parse', 'HEAD^{tree}'),
    statusBefore, statusAfter: git('status', '--porcelain'),
    machine: `${os.platform()} ${os.arch()} ${os.release()}`, node: process.version,
    tags: git('tag').split('\n').filter(Boolean).length,
    time: run('date', [], { env: { ...process.env, TZ: 'America/New_York' } }).stdout.trim(),
    gateExit: gate.status, gateLast: gateLines[gateLines.length - 1], gateLog,
    ratchets: ratchetRows(headReport, named), ratchetRule: opt('ratchets') ? `--ratchets=${opt('ratchets')}` : 'test/ratchetFiles.json',
    diffStat: git('diff', '--stat', baseSha, headSha), baseSource, cmp: compareReports(baseReport, headReport),
  };
  fs.writeFileSync(path.join(outdir, 'STAMP.md'), renderStamp(facts));
  console.log(`wrote ${path.join(outdir, 'STAMP.md')} (gate exit ${gate.status}; vanished ${facts.cmp.vanished.length}, skipped ${facts.cmp.skipped.length}, new skipped ${facts.cmp.newSkipped.length})`);
  return gate.status === 0 ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let code;
  try { code = main(process.argv.slice(2)); } catch (e) { console.error(`could not stamp: ${e.message}`); code = 2; } // an error is a refusal (2), never the gate's 1
  process.exit(code);
}
