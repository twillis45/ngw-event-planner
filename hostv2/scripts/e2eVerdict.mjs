#!/usr/bin/env node
// ─── THE E2E MERGE VERDICT, WITH THE KNOWN-RED LIST IN IT (12/21/2026) ───
// Before this, only the vitest step read test/knownRed.json. The e2e shards run plain Playwright and e2eTotal.mjs fails on ANY
// red, so listing a Playwright cell never changed the e2e verdict and the check could not turn green. This is the verdict the
// merge job now uses. It fails on:
//   (a) a Playwright failure NOT listed in knownRed.json (matched by id, exactly as checkKnownRed.mjs does)
//   (b) a cancelled shard (the job result is "cancelled": no verdict exists for that slice)
//   (c) missing blobs (fewer blob zips than shards ran, so part of the suite was never measured)
//   (d) an empty merge (no passing test at all: the blobs did not merge)
//   (e) report.errors (a globalSetup or webServer failure still writes a blob and a few cells; it must not read as "just the listed red")
//   (f) a test that was expected to run and has no result, or only skipped/interrupted ones (it never ran, e.g. a bail-out)
// and passes when every red cell is listed. It prints each unlisted failure. Listed-and-still-red cells are counted, not hidden.
// Stale entries of the MAIN list (listed but now passing) are a notice only here: the vitest gate owns that list's shrink rules. The
// vitest gate never sees a Playwright cell, so a stale OLD-baseline entry (its cell passes) FAILS here instead.
//   (g) knownRedOldBaseline.json expired (expiryProblems; `now` is injected for the test)
//   (h) a stale old-baseline entry
//   (j) a knownRed.json entry with no owner or expiry, or an expired one (ownershipProblems; checked by the command, on the committed list)
//   (i) --release (ref or base_ref is main): ANY old-baseline entry, or any entry with disposition "defect", fails: it must not ship
// usage: node scripts/e2eVerdict.mjs <merged.json> --blobs-dir=<dir> --expect=<n> [--shard-result=<success|failure|cancelled|skipped>] [--release]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluate, results, expiryProblems, ownershipProblems, entryFps, LIST, BASELINE, OLD_LIST } from './checkKnownRed.mjs';

// Playwright's blob reporter writes one report-*.zip per shard.
export const countBlobs = (dir) => {
  try { return fs.readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('.zip')).length; } catch { return 0; }
};

// Tests that were meant to run but have no result, or only skipped/interrupted ones. A test the author skipped has expectedStatus 'skipped'.
export function neverRan(report) {
  const out = [];
  const walk = (suite, titles) => {
    const here = suite.title && suite.title !== suite.file ? [...titles, suite.title] : titles;
    for (const sp of suite.specs || []) for (const t of sp.tests || []) {
      if (t.expectedStatus === 'skipped') continue;
      const res = t.results || [];
      if (!res.length || res.every((r) => r.status === 'skipped' || r.status === 'interrupted')) out.push(`${sp.file} > ${[...here, sp.title].join(' > ')} [${t.projectName || t.projectId || ''}]`);
    }
    for (const c of suite.suites || []) walk(c, here);
  };
  for (const s of report.suites || []) walk(s, []);
  return out;
}

// Every test entry in a merged JSON report (a test once, however many attempts it had).
export function countReportTests(report) {
  let n = 0;
  const walk = (s) => { for (const sp of s.specs || []) n += (sp.tests || []).length; for (const c of s.suites || []) walk(c); };
  for (const s of report.suites || []) walk(s);
  return n;
}

// -> { ok, problems: string[], lines: string[] }
export function verdict({ report, list, baseline, oldList, blobCount, expectBlobs, expectTests, shardResult, now = new Date(), release = false }) {
  const problems = []; const lines = []; let summary = '';
  problems.push(...expiryProblems(oldList || { entries: [] }, now));
  const unfp = ((oldList && oldList.entries) || []).filter((e) => !entryFps(e).length);
  if (unfp.length) problems.push(`${unfp.length} old-baseline entr${unfp.length === 1 ? 'y has' : 'ies have'} no fingerprint (an old-baseline entry never matches by id alone):\n${unfp.slice(0, 20).map((e) => '  ' + e.id).join('\n')}`);
  if (release) {
    const blocked = [...((oldList && oldList.entries) || []).map((e) => `old baseline: ${e.id}`), ...[...((list && list.entries) || [])].filter((e) => e.disposition === 'defect').map((e) => `defect: ${e.id}`)];
    if (blocked.length) problems.push(`RELEASE BLOCKED (ref or base_ref is main): ${blocked.length} old-baseline entr${blocked.length === 1 ? 'y' : 'ies'} or confirmed defect(s) may not ship:\n${blocked.slice(0, 20).map((x) => '  ' + x).join('\n')}`);
  }
  if (shardResult === 'cancelled') problems.push('an e2e shard was CANCELLED: no verdict exists for its slice (timeout or superseded run)');
  if (blobCount < expectBlobs) problems.push(`missing blobs: ${blobCount} of ${expectBlobs} shard reports arrived, so part of the suite was never measured`);
  if (report) {
    // THE TOTAL GUARD (12/24/2026): under `--test-list` Playwright does not fail a shard whose list matched nothing, so an empty or short
    // shard is GREEN and still uploads a blob. The blob count cannot see it; the number of tests in the merged report can.
    if (expectTests !== undefined && !(Number.isInteger(expectTests) && expectTests > 0)) problems.push(`--tests must be a positive integer, got ${expectTests}: the total guard cannot be silently skipped`);
    else if (expectTests !== undefined) {
      const got = countReportTests(report);
      if (got !== expectTests) problems.push(`the merged report holds ${got} test(s) but the suite enumerates ${expectTests}: a shard ran short, empty, or twice (--tests=${expectTests})`);
    }
    if (Array.isArray(report.errors) && report.errors.length) problems.push(`the merged report carries ${report.errors.length} run-level error(s) (global setup / web server / worker):\n${report.errors.slice(0, 5).map((e) => '  ' + String(e.message || e).split('\n')[0]).join('\n')}`);
    const unran = neverRan(report);
    if (unran.length) problems.push(`${unran.length} test(s) expected to run never produced a result:\n${unran.slice(0, 20).map((x) => '  ' + x).join('\n')}`);
    const s = report.stats || {};
    const n = (k) => (Number.isFinite(s[k]) ? s[k] : -1);
    lines.push(`e2e MERGED TOTAL — ${n('expected')} passed · ${n('skipped')} skipped · ${n('unexpected')} failed · ${n('flaky')} flaky`);
    if (n('expected') <= 0) problems.push('the merged report contains no passing tests: the blobs are empty or did not merge');
    const r = evaluate([report], list, baseline, [], oldList);
    if (r.overlap.length) problems.push(`${r.overlap.length} id(s) are in both knownRed.json and knownRedOldBaseline.json:\n${r.overlap.slice(0, 20).map((x) => '  ' + x).join('\n')}`);
    const failed = [...results(report)].filter(([, st]) => st === 'failed').length;
    if (shardResult === 'failure' && failed === 0) problems.push('a shard FAILED but the merged report has no failing cell: nothing listed explains it (setup, build or runner failure)');
    if (r.mismatch.length) problems.push(`${r.mismatch.length} LISTED cell(s) fail for a NEW reason (the failure fingerprint differs from the entry's, so the cell is treated as unlisted):\n${r.mismatch.slice(0, 20).map((x) => '  ' + x).join('\n')}`);
    if (r.newFailures.length) problems.push(`${r.newFailures.length} UNLISTED failure(s), not in knownRed.json / knownRedOldBaseline.json (or listed with a different fingerprint):\n${r.newFailures.map((x) => '  ' + x).join('\n')}`);
    lines.push(`known red: ${r.noFingerprint} listed Playwright entr${r.noFingerprint === 1 ? 'y has' : 'ies have'} no fingerprint (id-only matching)`);
    if (r.staleOld.length) problems.push(`${r.staleOld.length} STALE old-baseline entr${r.staleOld.length === 1 ? 'y' : 'ies'} (the cell now passes; the vitest gate never sees Playwright cells, so this is the only place it is caught): delete from knownRedOldBaseline.json and lower its ceiling:\n${r.staleOld.map((x) => '  ' + x).join('\n')}`);
    const oldIds = new Set(((oldList && oldList.entries) || []).map((e) => e.id));
    summary = oldIds.size ? `${r.stillRed.length} known failures, ${r.defects.filter((i) => oldIds.has(i)).length} confirmed defects` : `${r.stillRed.length} known failures, confirmed defects n/a (no old-baseline entries)`;
    lines.push(summary);
    lines.push(`known red: ${r.stillRed.length} of ${failed} failing cell(s) are listed and ignored; ${r.stale.length} listed entr${r.stale.length === 1 ? 'y' : 'ies'} now pass (main list: notice only, the vitest gate owns it; old baseline: failed above)`);
    if (r.stale.length) lines.push('stale (now passing):\n' + r.stale.map((x) => '  ' + x).join('\n'));
  } else problems.push('no merged report to read');
  return { ok: problems.length === 0, problems, lines, summary };
}

function main(argv) {
  const arg = (k) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
  const file = argv.find((a) => !a.startsWith('--'));
  if (!file || !arg('expect')) { console.error('usage: e2eVerdict.mjs <merged.json> --blobs-dir=<dir> --expect=<n> [--tests=<n>] [--shard-result=<r>]'); return 2; }
  let report = null;
  const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
  try { report = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error(`could not read the merged report at ${file}: ${e.message}`); }
  const v = verdict({
    report,
    list,
    baseline: JSON.parse(fs.readFileSync(BASELINE, 'utf8')),
    oldList: JSON.parse(fs.readFileSync(arg('old-list') || OLD_LIST, 'utf8')), // --old-list: a test hook for a populated file
    blobCount: countBlobs(arg('blobs-dir')),
    expectBlobs: Number(arg('expect')),
    expectTests: argv.some((a) => a === '--tests' || a.startsWith('--tests=')) ? Number(arg('tests')) : undefined, // present but empty/garbled -> NaN -> a hard problem, never a dropped guard
    shardResult: arg('shard-result'),
    release: argv.includes('--release'),
  });
  const unowned = ownershipProblems(list.entries);
  if (unowned.length) v.problems.push(`${unowned.length} problem(s) with the owner or expiry of knownRed.json entries:\n${unowned.map((x) => '  ' + x).join('\n')}`);
  for (const l of v.lines) console.log(l);
  if (process.env.GITHUB_STEP_SUMMARY && v.lines[0]) { try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${v.lines[0]}\n${v.summary ? `${v.summary}\n` : ''}`); } catch { /* not fatal */ } }
  for (const p of v.problems) console.error(`::error::${p}`);
  return v.ok && !unowned.length ? 0 : 1;
}

// exitCode, never process.exit(): a pipe is written asynchronously on macOS, and exiting at once cut a long list of names at 8192 bytes.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
