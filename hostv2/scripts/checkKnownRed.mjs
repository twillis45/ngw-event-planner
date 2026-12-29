#!/usr/bin/env node
// ─── THE KNOWN-RED PILE IS ONE OWNED LIST THAT CAN ONLY SHRINK (owner 12/16/2026) ───
// hostv2/test/knownRed.json is every test that is red on the base commit, each with an owner area, a cause, a first-seen
// date and whether it was reproduced or inferred. This script takes a Playwright, vitest or jest JSON report and fails when:
//   (a) a failing test is NOT in the list            -> a new regression (or a new red nobody owns)
//   (b) a listed test now PASSES in this report       -> a stale entry; delete it, so the list only shrinks
//   (c) the list is longer than knownRedBaseline.json -> counts only fall; never raised (singleSourceBaseline.json doctrine)
//   (g) a listed entry has no "owner" or no valid "expires", or has expired (ownershipProblems; e2eVerdict.mjs runs it too)
// usage: node scripts/checkKnownRed.mjs <report.json> [more.json ...]   (the kind is read from the report's shape and file paths)
//        node scripts/checkKnownRed.mjs --show-ignored <report.json>   (also prints every listed test that is still red here, i.e. what the check let through)
//        node scripts/checkKnownRed.mjs --new-files <report.json>   (prints the vitest files that hold a new failure, one per line: the gate reruns each ALONE)
//        node scripts/checkKnownRed.mjs --alone=<solo.json> ... <report.json>   (a new failure that is green in a solo rerun is a load flake: warned, never a stop)
//        node scripts/checkKnownRed.mjs --lower-baseline     (sets the baseline to the list length; refuses to raise it)
// Tests the report never ran are NOT stale (a neighbor run covers a few specs); they are counted as "not in this report".
// Ids: playwright `e2e/<file> > <describe > ...title> [project]`, vitest/jest `<kind>:<repo-relative file> > <fullName>`.
// Line numbers are not part of an id: they drift on every edit and would turn a moved test into a "new" failure.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIST = path.join(HERE, '..', 'test', 'knownRed.json');
export const BASELINE = path.join(HERE, '..', 'test', 'knownRedBaseline.json');
// Cells that are also red on the OLD CI baseline with the same fingerprint. Own file, own ceiling (knownRedRatchets.test.mjs).
export const OLD_LIST = path.join(HERE, '..', 'test', 'knownRedOldBaseline.json');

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

// ─── FINGERPRINTS: a listed cell that fails for a NEW reason is a regression, not "still the known red" ───
// A fingerprint is a hash of the ANSI-stripped, normalized error message (Expected/Received included, the call log and code frame
// left out) plus the SOURCE TEXT of the failing spec line (the `>` row of the code frame; never line:col, which drifts).
const stripAnsi = (s) => String(s || '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
const normMsg = (s) => s
  .replace(/\/(?:home\/runner\/work|Users|tmp|home)\/[^\s'")]*?\/hostv2\//g, '')
  .replace(/(?:\/home\/runner\/work|\/Users|\/tmp|\/home)\/[^\s'")]+/g, '<path>')
  .replace(/((?:localhost|127\.0\.0\.1|0\.0\.0\.0)):\d{2,5}/g, '$1:PORT')
  .replace(/\b\d+(?:\.\d+)?\s?ms\b/g, 'Nms')
  .replace(/\b\d{4}-\d\d-\d\dT[\d:.]+Z\b/g, '<ts>')
  .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, '<uuid>')
  .replace(/(Failed to find context with id) [0-9A-Fa-f]+/g, '$1 <id>')
  .replace(/\s+/g, ' ').trim();
const FRAME = /^\s*>?\s*\d+ \|/; // a code-frame row: "  12 |  code" or "> 13 |  code"
export function errorFingerprint(err) {
  const msg = stripAnsi(err && err.message);
  if (!msg.trim()) return null; // an errorless attempt has nothing to fingerprint (they all hashed to a9d40c4dcad3 before); null never matches an entry
  const snippet = stripAnsi(err && err.snippet) || msg;
  const lines = snippet.split('\n');
  const marked = lines.find((l) => /^>\s*\d+ \|/.test(l));
  const src = marked ? marked.replace(/^>\s*\d+ \|/, '').trim() : '';
  const head = msg.split(/\n\s*Call log:/)[0].split('\n').filter((l) => !FRAME.test(l) && !/^\s*\|/.test(l) && !/^\s+at /.test(l)).join('\n');
  return crypto.createHash('sha1').update(normMsg(head) + '\n--\n' + normMsg(src)).digest('hex').slice(0, 12);
}
// -> Map id -> [fingerprint of every error of every FAILED attempt, null for one with no message]   (Playwright only; same ids as results())
export function fingerprints(report) {
  const out = new Map();
  if (!report || !Array.isArray(report.suites)) return out;
  const walk = (s, titles) => {
    const here = s.title && s.title !== s.file ? [...titles, s.title] : titles;
    for (const sp of s.specs || []) for (const t of sp.tests || []) {
      if (t.status !== 'unexpected') continue;
      const id = `e2e/${sp.file} > ${[...here, sp.title].join(' > ')} [${t.projectName || t.projectId || ''}]`;
      const fails = (t.results || []).filter((r) => r.status && r.status !== 'passed' && r.status !== 'skipped' && r.status !== 'interrupted');
      // ONE fingerprint PER ERROR of every failed attempt (expect.soft and teardown add errors): a new second error can no longer hide behind the first.
      // An attempt with no error message at all contributes a single null.
      out.set(id, fails.flatMap((r) => {
        const errs = (r.errors && r.errors.length ? r.errors : [r.error || {}]);
        return errs.map((e) => errorFingerprint({ message: stripAnsi(e.message), snippet: e.snippet }));
      }));
    }
    for (const c of s.suites || []) walk(c, here);
  };
  for (const s of report.suites) walk(s, []);
  return out;
}
export const entryFps = (e) => (Array.isArray(e.fingerprints) ? e.fingerprints : e.fingerprint ? [e.fingerprint] : []);

// The old-baseline ratchet, as a pure function so the test can feed it broken files. -> string[] of problems (empty = ok).
// The ceiling is an EXACT count: the file must hold precisely that many entries, so a shrink forces the constant down in the same edit
// and a raise is a separate reviewed edit to the constant.
export const DISPOSITIONS = ['defect', 'stale'];
export function oldBaselineProblems(old, mainEntries, ceiling) {
  const O = old.entries || []; const bad = [];
  if (old.count !== O.length) bad.push(`count field ${old.count} != ${O.length} entries`);
  if (O.length !== ceiling) bad.push(`${O.length} entries differ from the hard-coded ceiling ${ceiling} (an exact count: shrinking lowers it, raising it is a separate reviewed edit)`);
  for (const e of O) {
    if (!entryFps(e).length) bad.push(`no fingerprint: ${e.id}`);
    if (e.causeId !== 'C24') bad.push(`causeId is not C24: ${e.id}`);
    if (!DISPOSITIONS.includes(e.disposition)) bad.push(`disposition is not one of ${DISPOSITIONS.join('|')}: ${e.id}`);
  }
  const ids = O.map((e) => e.id);
  if (ids.length !== new Set(ids).size) bad.push('duplicate id(s) inside the old-baseline file');
  const main = new Set(mainEntries.map((e) => e.id));
  for (const i of ids) if (main.has(i)) bad.push(`overlaps knownRed.json: ${i}`);
  return bad;
}

// THE EXPIRY RULE, in one place: `expires` is a real YYYY-MM-DD, and it has expired once the UTC date of `now` is later than it.
function expiryState(exp, now) {
  const valid = typeof exp === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(exp) && !Number.isNaN(Date.parse(exp + 'T00:00:00Z')) && new Date(exp + 'T00:00:00Z').toISOString().slice(0, 10) === exp;
  const today = new Date(now).toISOString().slice(0, 10);
  return { valid, today, expired: valid && today > exp };
}

// The old-baseline list EXPIRES. A non-empty list needs a valid `expires`, and once it has expired the list fails (it must be emptied or
// re-reviewed). An empty list never expires. `now` is injected so the test pins the date.
export function expiryProblems(old, now = new Date()) {
  if (!(old.entries || []).length) return [];
  const exp = old.expires;
  const { valid, today, expired } = expiryState(exp, now);
  if (!valid) return [`knownRedOldBaseline.json has entries but no valid "expires" (YYYY-MM-DD): ${JSON.stringify(exp)}`];
  return expired ? [`knownRedOldBaseline.json EXPIRED on ${exp} (today, UTC, is ${today}): empty it or re-review it`] : [];
}

// Every knownRed.json entry has a named `owner` and its own `expires` (owner approved 12/25/2026). -> string[], each naming the id.
export function ownershipProblems(entries, now = new Date()) {
  return entries.flatMap((e) => {
    const bad = [];
    if (typeof e.owner !== 'string' || !e.owner.trim()) bad.push(`no "owner": ${e.id}`);
    const { valid, today, expired } = expiryState(e.expires, now);
    if (!valid) bad.push(`no valid "expires" (YYYY-MM-DD): ${e.id}`);
    else if (expired) bad.push(`EXPIRED on ${e.expires} (today, UTC, is ${today}): ${e.id}`);
    return bad;
  });
}

// oldList (optional): knownRedOldBaseline.json. Its cells are matched exactly like the main list; ids must not overlap.
export function evaluate(reports, list, baseline, aloneReports = [], oldList = { entries: [] }) {
  const seen = new Map(); const fps = new Map();
  for (const r of reports) { for (const [id, st] of results(r)) seen.set(id, st); for (const [id, f] of fingerprints(r)) fps.set(id, f); }
  const mainEntries = list.entries || []; const oldEntries = oldList.entries || [];
  const listed = new Map([...oldEntries, ...mainEntries].map((e) => [e.id, e]));
  const overlap = oldEntries.filter((e) => mainEntries.some((m) => m.id === e.id)).map((e) => e.id);
  // EVERY failed attempt of a fingerprinted e2e cell must match the entry, FAIL-CLOSED: no recorded attempt, or an errorless (null) one, is a
  // mismatch, and a mismatch makes the cell UNLISTED. No fingerprint on the entry: id-only.
  const mismatch = [...listed].filter(([id, e]) => {
    if (seen.get(id) !== 'failed' || !id.startsWith('e2e/') || !entryFps(e).length) return false;
    const got = fps.get(id); const allowed = entryFps(e);
    return !got?.length || got.some((f) => !f || !allowed.includes(f));
  }).map(([id]) => id);
  const unlisted = [...seen].filter(([id, st]) => st === 'failed' && (!listed.has(id) || mismatch.includes(id))).map(([id]) => id);
  const noFingerprint = [...listed.values()].filter((e) => e.kind === 'playwright' && !entryFps(e).length).length;
  // A solo rerun is the tiebreaker: red in the full run but green alone is load (a 5000 ms timeout) or a flake, not a regression.
  // Only a name the solo run PROVES green is let go; a name the solo run did not report, or reports red, stays new.
  const alone = new Map();
  for (const r of aloneReports) for (const [id, st] of results(r)) alone.set(id, st);
  const newFailures = unlisted.filter((id) => alone.get(id) !== 'passed');
  const flaky = unlisted.filter((id) => alone.get(id) === 'passed');
  // An entry marked `staleWhere` is red in one environment and green in another by design (e.g. only where the v* tags are fetched), so passing is not stale.
  const stale = [...listed.keys()].filter((id) => seen.get(id) === 'passed' && !listed.get(id).staleWhere);
  const stillRed = [...listed.keys()].filter((id) => seen.get(id) === 'failed' && !mismatch.includes(id));
  const oldIds = new Set(oldEntries.map((e) => e.id));
  const staleOld = stale.filter((id) => oldIds.has(id));
  const defects = stillRed.filter((id) => listed.get(id).disposition === 'defect');
  const notInReport = [...listed.keys()].filter((id) => !seen.has(id));
  const duplicates = mainEntries.length + oldEntries.length - listed.size - overlap.length;
  const rose = (list.entries || []).length > baseline.entries;
  return { newFailures, flaky, stale, stillRed, notInReport, rose, count: (list.entries || []).length, baselineCount: baseline.entries, duplicates, mismatch, overlap, noFingerprint, oldCount: oldEntries.length, staleOld, defects };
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
    const bad = evaluate([report], list, JSON.parse(fs.readFileSync(BASELINE, 'utf8')), [], JSON.parse(fs.readFileSync(OLD_LIST, 'utf8'))).newFailures;
    const byFile = new Set(bad.filter((id) => id.startsWith('vitest:')).map((id) => id.split(' > ')[0].replace(/^vitest:(hostv2\/)?/, '')));
    for (const f of byFile) console.log(f);
    return 0;
  }
  if (!files.length) { console.error('usage: checkKnownRed.mjs <report.json> [...] | --lower-baseline'); return 2; }
  const reports = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const aloneReports = argv.filter((a) => a.startsWith('--alone=')).map((a) => JSON.parse(fs.readFileSync(a.slice(8), 'utf8')));
  const list = JSON.parse(fs.readFileSync(LIST, 'utf8'));
  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  const r = evaluate(reports, list, baseline, aloneReports, JSON.parse(fs.readFileSync(OLD_LIST, 'utf8')));
  const show = (h, a) => { if (a.length) console.log(`${h} (${a.length})\n${a.map((x) => '  ' + x).join('\n')}`); };
  show('WARNING: red in the full run, green alone (load/flake); NOT counted as new, but look at them', r.flaky);
  show('(a) NEW FAILURES, not in knownRed.json: fix them or own them', r.newFailures);
  if (argv.includes('--show-ignored')) show('(i) KNOWN RED, IGNORED (listed, still red here; not a new failure)', r.stillRed);
  show('(b) STALE ENTRIES, now passing: delete from knownRed.json, then --lower-baseline', r.stale);
  if (r.rose) console.log(`(c) THE LIST ROSE: ${r.count} entries vs baseline ${r.baselineCount}. Counts only fall.`);
  if (r.duplicates) console.log(`(d) ${r.duplicates} duplicate id(s) in knownRed.json`);
  if (r.overlap.length) console.log(`(e) ${r.overlap.length} id(s) in BOTH knownRed.json and knownRedOldBaseline.json`);
  if (r.mismatch.length) console.log(`(f) listed but failing for a NEW reason (fingerprint differs; counted as new) (${r.mismatch.length})\n${r.mismatch.map((x) => '  ' + x).join('\n')}`);
  const unowned = ownershipProblems(list.entries);
  show('(g) UNOWNED OR EXPIRED entries in knownRed.json: fix them or remove them', unowned);
  console.log(`playwright entries without a fingerprint (id-only matching): ${r.noFingerprint}`);
  console.log(`known red: ${r.count} listed, ${r.stillRed.length} still red here, ${r.notInReport.length} not in this report, ${r.stale.length} stale, ${r.newFailures.length} new, ${r.flaky.length} load/flake (green alone)`);
  return r.newFailures.length || r.stale.length || r.rose || r.duplicates || r.overlap.length || unowned.length ? 1 : 0;
}

// exitCode, never process.exit(): a pipe is written asynchronously on macOS, and exiting at once cut a long list of names at 8192 bytes.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
