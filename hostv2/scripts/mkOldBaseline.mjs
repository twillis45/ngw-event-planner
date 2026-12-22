#!/usr/bin/env node
// Emits CANDIDATE knownRedOldBaseline.json entries, each WITH a fingerprint, from a merged Playwright JSON report (the e2e job's
// merged.json). It never writes test/knownRed*.json: the file is populated only by a reviewed edit that also raises the ceiling
// in knownRedRatchets.test.mjs.
// usage: node scripts/mkOldBaseline.mjs <merged.json> [--only=<ids.json>] [--run=<ci run id>] [--first-seen=YYYY-MM-DD] [--out=<file>]
//   --only   a JSON array of ids, or {entries:[{id}]}: keep just those cells (e.g. the cells red on the old baseline's own run)
// The fingerprint comes from the report's error message + code frame (checkKnownRed.errorFingerprint), so the CI logs are not
// needed; the report must be the one from the CI run whose failures are being waived, not a local run.
import fs from 'node:fs';
import { results, fingerprints, LIST, OLD_LIST } from './checkKnownRed.mjs';

export function candidates(report, { only, listedIds = new Set(), run = '', firstSeen = new Date().toISOString().slice(0, 10) } = {}) {
  const fps = fingerprints(report);
  const out = [];
  for (const [id, st] of results(report)) {
    if (st !== 'failed' || listedIds.has(id) || (only && !only.has(id))) continue;
    const m = /^e2e\/(.+?) > (.+) \[(.+)\]$/.exec(id);
    if (!m) continue;
    const f = [...new Set(fps.get(id) || [])];
    if (!f.length) continue; // no error recorded, so nothing to fingerprint: never emit an unfingerprinted old-baseline entry
    out.push({
      id, kind: 'playwright', file: `e2e/${m[1]}`, title: m[2], project: m[3],
      area: 'Old on CI baseline, same fingerprint in CI', causeId: 'C24', firstSeen,
      cause: 'Old on CI baseline, same fingerprint in CI; not a regression waiver; may only shrink.',
      status: 'reproduced', evidence: run ? `CI run ${run}` : 'CI merged report', fingerprints: f,
    });
  }
  return out;
}

function main(argv) {
  const arg = (k) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
  const file = argv.find((a) => !a.startsWith('--'));
  if (!file) { console.error('usage: mkOldBaseline.mjs <merged.json> [--only=<ids.json>] [--run=<id>] [--first-seen=<date>] [--out=<file>]'); return 2; }
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const o = arg('only') ? JSON.parse(fs.readFileSync(arg('only'), 'utf8')) : null;
  const only = o ? new Set((Array.isArray(o) ? o : o.entries).map((x) => (typeof x === 'string' ? x : x.id))) : null;
  const listedIds = new Set([LIST, OLD_LIST].flatMap((p) => JSON.parse(fs.readFileSync(p, 'utf8')).entries.map((e) => e.id)));
  const c = candidates(report, { only, listedIds, run: arg('run'), firstSeen: arg('first-seen') || undefined });
  const text = JSON.stringify({ candidates: c.length, entries: c }, null, 1) + '\n';
  if (arg('out')) fs.writeFileSync(arg('out'), text); else process.stdout.write(text);
  console.error(`${c.length} candidate old-baseline entr${c.length === 1 ? 'y' : 'ies'} (already-listed cells and cells with no recorded error are skipped)`);
  return 0;
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) process.exit(main(process.argv.slice(2)));
