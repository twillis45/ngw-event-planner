#!/usr/bin/env node
// ─── THE KNOWN-RED PILE IS ONE OWNED LIST THAT CAN ONLY SHRINK (owner 12/16/2026) ───
// hostv2/test/knownRed.json is every test that is red on the base commit, each with an owner area, a cause, a first-seen
// date and whether it was reproduced or inferred. This script takes a Playwright, vitest or jest JSON report and fails when:
//   (a) a failing test is NOT in the list            -> a new regression (or a new red nobody owns)
//   (b) a listed test now PASSES in this report       -> a stale entry; delete it, so the list only shrinks
//   (c) the list is longer than knownRedBaseline.json -> counts only fall; never raised (singleSourceBaseline.json doctrine)
// usage: node scripts/checkKnownRed.mjs <report.json> [more.json ...]   (the kind is read from the report's shape and file paths)
//        node scripts/checkKnownRed.mjs --show-ignored <report.json>   (also prints every listed test that is still red here, i.e. what the check let through)
//        node scripts/checkKnownRed.mjs --new-files <report.json>   (prints the vitest files that hold a new failure, one per line: the gate reruns each ALONE)
//        node scripts/checkKnownRed.mjs --alone=<solo.json> ... <report.json>   (a new failure that is green in a solo rerun is a load flake: warned, never a stop)
//        node scripts/checkKnownRed.mjs --lower-baseline     (sets the baseline to the list length; refuses to raise it)
// Tests the report never ran are NOT stale (a neighbor run covers a few specs); they are counted as "not in this report".
// Ids: playwright `e2e/<file> > <describe > ...title> [project]`, vitest/jest `<kind>:<repo-relative file> > <fullName>`.
// Line numbers are not part of an id: they drift on every edit and would turn a moved test into a "new" failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIST = path.join(HERE, '..', 'test', 'knownRed.json');
export const BASELINE = path.join(HERE, '..', 'test', 'knownRedBaseline.json');

// vitest lives under hostv2/, jest under the repo-root src/; the absolute prefix is machine-specific, so cut it.
const relFile = (p) => {
  const s = String(p).replace(/\\/g, '/');
  const i = s.lastIndexOf('/hostv2/');
  if (i >= 0) return s.slice(i + 1);
  const j = s.indexOf('/src/');
  return j >= 0 ? s.slice(j + 1) : s;
};
const kindOfFile = (p) => (String(p).includes('/hostv2/') ? 'vitest' : 'jest');

export function detectKind(report) {
  if (report && Array.isArray(report.suites)) return 'playwright';
  if (report && Array.isArray(report.testResults)) return 'vitest';
  throw new Error('not a Playwright or vitest/jest JSON report (no suites[] and no testResults[])');
}

// -> Map id -> 'failed' | 'passed'   (skipped, todo and interrupted tests are left out: they prove nothing either way)
export function results(report, kind = detectKind(report)) {
  const out = new Map();
  if (kind === 'playwright') {
    const walk = (s, titles) => {
      const here = s.title && s.title !== s.file ? [...titles, s.title] : titles;
      for (const sp of s.specs || []) {
        for (const t of sp.tests || []) {
          const id = `e2e/${sp.file} > ${[...here, sp.title].join(' > ')} [${t.projectName || t.projectId || ''}]`;
          const st = t.status; // expected | unexpected | flaky | skipped
          if (st === 'unexpected') out.set(id, 'failed');
          else if (st === 'expected' || st === 'flaky') out.set(id, 'passed');
        }
      }
      for (const c of s.suites || []) walk(c, here);
    };
    for (const s of report.suites) walk(s, []);
    return out;
  }
  for (const f of report.testResults || []) {
    const file = `${kindOfFile(f.name)}:${relFile(f.name)}`;
    const a = f.assertionResults || [];
    if (!a.length && f.status === 'failed') out.set(`${file} > (file did not load)`, 'failed');
    for (const t of a) {
      if (t.status === 'failed') out.set(`${file} > ${t.fullName || t.title}`, 'failed');
      else if (t.status === 'passed') out.set(`${file} > ${t.fullName || t.title}`, 'passed');
    }
  }
  return out;
}

export function evaluate(reports, list, baseline, aloneReports = []) {
  const seen = new Map();
  for (const r of reports) for (const [id, st] of results(r)) seen.set(id, st);
  const listed = new Map((list.entries || []).map((e) => [e.id, e]));
  const unlisted = [...seen].filter(([id, st]) => st === 'failed' && !listed.has(id)).map(([id]) => id);
  // A solo rerun is the tiebreaker: red in the full run but green alone is load (a 5000 ms timeout) or a flake, not a regression.
  // Only a name the solo run PROVES green is let go; a name the solo run did not report, or reports red, stays new.
  const alone = new Map();
  for (const r of aloneReports) for (const [id, st] of results(r)) alone.set(id, st);
  const newFailures = unlisted.filter((id) => alone.get(id) !== 'passed');
  const flaky = unlisted.filter((id) => alone.get(id) === 'passed');
  // An entry marked `staleWhere` is red in one environment and green in another by design (e.g. only where the v* tags are fetched), so passing is not stale.
  const stale = [...listed.keys()].filter((id) => seen.get(id) === 'passed' && !listed.get(id).staleWhere);
  const stillRed = [...listed.keys()].filter((id) => seen.get(id) === 'failed');
  const notInReport = [...listed.keys()].filter((id) => !seen.has(id));
  const duplicates = (list.entries || []).length - listed.size;
  const rose = (list.entries || []).length > baseline.entries;
  return { newFailures, flaky, stale, stillRed, notInReport, rose, count: (list.entries || []).length, baselineCount: baseline.entries, duplicates };
}

function main(argv) {
  if (argv.includes('--lower-baseline')) {
    const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
    const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
    const n = list.entries.length;
    if (n > base.entries) {
      console.error(`REFUSED: the list has ${n} entries and the baseline ${base.entries}. The baseline is never raised.`);
      return 2;
    }
    fs.writeFileSync(BASELINE, JSON.stringify({ ...base, entries: n }, null, 1) + '\n');
    console.log(`baseline: ${base.entries} -> ${n}`);
    return 0;
  }
  const files = argv.filter((a) => !a.startsWith('--'));
  if (argv.includes('--new-files')) {
    const report = JSON.parse(fs.readFileSync(files[0], 'utf8'));
    const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
    const bad = evaluate([report], list, JSON.parse(fs.readFileSync(BASELINE, 'utf8'))).newFailures;
    const byFile = new Set(bad.filter((id) => id.startsWith('vitest:')).map((id) => id.split(' > ')[0].replace(/^vitest:(hostv2\/)?/, '')));
    for (const f of byFile) console.log(f);
    return 0;
  }
  if (!files.length) { console.error('usage: checkKnownRed.mjs <report.json> [...] | --lower-baseline'); return 2; }
  const reports = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const aloneReports = argv.filter((a) => a.startsWith('--alone=')).map((a) => JSON.parse(fs.readFileSync(a.slice(8), 'utf8')));
  const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  const r = evaluate(reports, list, baseline, aloneReports);
  const show = (h, a) => { if (a.length) console.log(`${h} (${a.length})\n${a.map((x) => '  ' + x).join('\n')}`); };
  show('WARNING: red in the full run, green alone (load/flake); NOT counted as new, but look at them', r.flaky);
  show('(a) NEW FAILURES, not in knownRed.json: fix them or own them', r.newFailures);
  if (argv.includes('--show-ignored')) show('(i) KNOWN RED, IGNORED (listed, still red here; not a new failure)', r.stillRed);
  show('(b) STALE ENTRIES, now passing: delete from knownRed.json, then --lower-baseline', r.stale);
  if (r.rose) console.log(`(c) THE LIST ROSE: ${r.count} entries vs baseline ${r.baselineCount}. Counts only fall.`);
  if (r.duplicates) console.log(`(d) ${r.duplicates} duplicate id(s) in knownRed.json`);
  console.log(`known red: ${r.count} listed, ${r.stillRed.length} still red here, ${r.notInReport.length} not in this report, ${r.stale.length} stale, ${r.newFailures.length} new, ${r.flaky.length} load/flake (green alone)`);
  return r.newFailures.length || r.stale.length || r.rose || r.duplicates ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
