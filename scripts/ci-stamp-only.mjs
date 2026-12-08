#!/usr/bin/env node
// ─── "DID THIS PUSH ONLY STAMP THE RELEASE NOTE?" (owner, 12/7/2026) ─────────
//
// checks.yml job `fast`, step "Stamp-only commit?". A PR carries a placeholder
// What's new `through`; the merge step replaces it with the real release name
// and pushes that one-line commit to the PR branch (scripts/calver.mjs,
// stamp-whats-new). Without this, every PR would pay a second full 30-minute
// run for a one-word change.
//
// The heavy jobs skip (a skipped job reports as passing to branch protection)
// ONLY when every one of these holds, and any doubt, error or missing token
// means "run everything":
//   1. a pull_request push (there is a previous head to compare against)
//   2. the diff from the previous head is exactly hostv2/src/whatsNew.json
//   3. that file is the previous one with the placeholder replaced by one real
//      release name and nothing else (calver.mjs isStampOnly)
//   4. the previous head passed every required job for real, not skipped
//      (REQUIRED below; a test pins it to checks.yml's job names)
//   5. nothing on the previous head is failed, cancelled or still running
//
// `fast` itself always runs in full on the stamp commit, so the stamped file is
// re-tested by the same rules as any other push.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { isStampOnly } from './calver.mjs';

export const FILE = 'hostv2/src/whatsNew.json';
// The check names branch protection knows (checks.yml job `name:` or key).
export const REQUIRED = ['jest', 'e2e', 'backend', 'cra-build', 'hostv2-build', 'WebKit critical journeys'];
const BAD = new Set(['failure', 'cancelled', 'timed_out', 'action_required', 'startup_failure', 'stale']);

export function decide({ event, before, files, beforeText, afterText, runs }) {
  if (event !== 'pull_request') return [false, 'not a pull_request run'];
  if (!before || /^0+$/.test(before)) return [false, 'no previous head (first push, or not a push)'];
  if (files.length !== 1 || files[0] !== FILE) return [false, `the push changed ${files.join(', ') || 'nothing'}, not only ${FILE}`];
  if (!isStampOnly(beforeText, afterText)) return [false, 'the file changed by more than a stamp'];
  const byName = new Map(runs.map((r) => [r.name, r]));
  for (const n of REQUIRED) {
    const r = byName.get(n);
    if (!r || r.status !== 'completed' || r.conclusion !== 'success') return [false, `previous head: "${n}" is ${r ? `${r.status}/${r.conclusion}` : 'missing'}, not a real success`];
  }
  const bad = runs.find((r) => r.status !== 'completed' || BAD.has(r.conclusion));
  if (bad) return [false, `previous head: "${bad.name}" is ${bad.status}/${bad.conclusion}`];
  return [true, 'only the release stamp changed, and the previous head passed every required job'];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { EVENT, BEFORE, HEAD, REPO } = process.env;
  const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  let result = [false, 'could not decide'];
  try {
    if (EVENT === 'pull_request' && BEFORE && !/^0+$/.test(BEFORE)) {
      const files = JSON.parse(gh(`repos/${REPO}/compare/${BEFORE}...${HEAD}`, '--jq', '[.files[].filename]'));
      const raw = (ref) => gh(`repos/${REPO}/contents/${FILE}?ref=${ref}`, '-H', 'Accept: application/vnd.github.raw');
      const runs = JSON.parse(gh(`repos/${REPO}/commits/${BEFORE}/check-runs?per_page=100`, '--jq', '[.check_runs[] | {name, status, conclusion}]'));
      const ok = files.length === 1 && files[0] === FILE;
      result = decide({ event: EVENT, before: BEFORE, files, runs, beforeText: ok ? raw(BEFORE) : '', afterText: ok ? raw(HEAD) : '' });
    } else result = decide({ event: EVENT, before: BEFORE, files: [], runs: [], beforeText: '', afterText: '' });
  } catch (e) { result = [false, `could not decide (${String(e.message).split('\n')[0]})`]; }
  console.log(`stamp_only=${result[0]}: ${result[1]}`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `stamp_only=${result[0]}\n`);
}
