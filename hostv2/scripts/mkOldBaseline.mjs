#!/usr/bin/env node
// Emits CANDIDATE knownRedOldBaseline.json entries, each WITH a fingerprint, from a merged Playwright JSON report (the e2e job's
// merged.json). It never writes test/knownRed*.json: the file is populated only by a reviewed edit that also raises the ceiling
// in knownRedRatchets.test.mjs.
// usage: node scripts/mkOldBaseline.mjs <current merged.json> --baseline=<merged Playwright json from the OLD baseline's own CI run>
//          [--exclude=<ids.json>] [--run=<ci run id>] [--first-seen=YYYY-MM-DD] [--out=<file>]
//   --baseline REQUIRED: a cell is a candidate only if it is red in the baseline report too AND EVERY failed attempt of it in the current
//              report has a fingerprint that is in the baseline cell's fingerprint set. A null/blank fingerprint (an errorless attempt)
//              is never emitted. "Red on the old baseline" is therefore measured, not assumed from the id.
//   --exclude  a JSON array of ids, or {entries:[{id}]}: drop those cells
// Candidates carry disposition:null: a reviewer sets 'defect' or 'stale', and oldBaselineProblems fails until they do.
// The fingerprint comes from the report's error message + code frame (checkKnownRed.errorFingerprint), so the CI logs are not
// needed; both reports must be CI runs, not local ones.
import fs from 'node:fs';
import { results, fingerprints, LIST, OLD_LIST } from './checkKnownRed.mjs';

export function candidates(report, { baseline, exclude = new Set(), listedIds = new Set(), run = '', firstSeen = new Date().toISOString().slice(0, 10) } = {}) {
  if (!baseline) throw new Error('mkOldBaseline needs the baseline report (--baseline=<merged Playwright json>)');
  const fps = fingerprints(report);
  const baseResults = results(baseline); const baseFps = fingerprints(baseline);
  const out = [];
  for (const [id, st] of results(report)) {
    if (st !== 'failed' || listedIds.has(id) || exclude.has(id)) continue;
    const m = /^e2e\/(.+?) > (.+) \[(.+)\]$/.exec(id);
    if (!m) continue;
    if (baseResults.get(id) !== 'failed') continue; // not red on the old baseline
    const allowed = new Set((baseFps.get(id) || []).filter(Boolean));
    const got = fps.get(id) || [];
    if (!got.length || !allowed.size) continue; // no recorded attempt on one side: nothing to compare
    if (got.some((f) => !f || !allowed.has(f))) continue; // a blank fingerprint, or ANY attempt whose reason the baseline never had
    out.push({
      id, kind: 'playwright', file: `e2e/${m[1]}`, title: m[2], project: m[3],
      area: 'Old on CI baseline, same fingerprint in CI', causeId: 'C24', firstSeen, disposition: null,
      cause: 'Old on CI baseline, same fingerprint in CI; not a regression waiver; may only shrink.',
      status: 'reproduced', evidence: run ? `CI run ${run}` : 'CI merged report', fingerprints: [...new Set(got)],
    });
  }
  return out;
}

function main(argv) {
  const arg = (k) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
  const file = argv.find((a) => !a.startsWith('--'));
  if (!file || !arg('baseline')) { console.error('usage: mkOldBaseline.mjs <merged.json> --baseline=<merged baseline.json> [--exclude=<ids.json>] [--run=<id>] [--first-seen=<date>] [--out=<file>]'); return 2; }
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const baseline = JSON.parse(fs.readFileSync(arg('baseline'), 'utf8'));
  const o = arg('exclude') ? JSON.parse(fs.readFileSync(arg('exclude'), 'utf8')) : [];
  const exclude = new Set((Array.isArray(o) ? o : o.entries).map((x) => (typeof x === 'string' ? x : x.id)));
  const listedIds = new Set([LIST, OLD_LIST].flatMap((p) => JSON.parse(fs.readFileSync(p, 'utf8')).entries.map((e) => e.id)));
  const c = candidates(report, { baseline, exclude, listedIds, run: arg('run'), firstSeen: arg('first-seen') || undefined });
  const text = JSON.stringify({ candidates: c.length, entries: c }, null, 1) + '\n';
  if (arg('out')) fs.writeFileSync(arg('out'), text); else process.stdout.write(text);
  console.error(`${c.length} candidate old-baseline entr${c.length === 1 ? 'y' : 'ies'} (skipped: already listed, excluded, green on the baseline, errorless, or any attempt with a fingerprint the baseline lacks)`);
  return 0;
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) process.exit(main(process.argv.slice(2)));
