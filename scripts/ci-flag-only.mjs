#!/usr/bin/env node
// ─── A FLAG-ONLY PR TAKES THE SHORT PATH (owner, 12/9/2026, 4:31 AM: "4 where useful") ───
// The depth look (?neu=1) is built as CSS that only applies behind the flag:
// every selector in hostv2/src/neu*.css starts with [data-neu] or .neu-, and a
// test (theSurfaceSystemHasOneLight) refuses anything else. A PR that changes
// ONLY those files (and their tests, and HANDOFF.md) cannot change the app a
// host sees without the flag, so on a pull_request it skips the 16 e2e shards,
// jest, the backend, the CRA build and WebKit. It still runs the fast gate
// (vitest, parity, the token gate, the scope test) and the hostv2 build.
// MAIN TAKES IT TOO (owner, 12/9/2026 8:38 AM: "push changes to show up right
// away"). A push to main whose own diff (before..after: one squash merge) is
// flag-only CSS skips the same heavy jobs, so the deploy that waits on Checks
// starts in minutes, not 40. The deploy job still runs its own unit suite and
// pytest. The decision is "no" on any other file, any other event, or any doubt.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const FLAG_CSS = /^hostv2\/src\/neu(-[a-z]+)?\.css$/;
export const ALLOWED = [FLAG_CSS, /^hostv2\/test\/[A-Za-z]+\.test\.mjs$/, /^HANDOFF\.md$/, /^handoff\/[a-z0-9.-]+\.md$/];

export function decide({ event, files }) {
  if (event !== 'pull_request' && event !== 'push') return [false, 'not a pull_request or push run'];
  if (!Array.isArray(files) || !files.length) return [false, 'no changed files read'];
  const other = files.filter((f) => !ALLOWED.some((re) => re.test(f)));
  if (other.length) return [false, `the PR changes ${other.slice(0, 3).join(', ')}${other.length > 3 ? '…' : ''}, not only the flag's CSS`];
  if (!files.some((f) => FLAG_CSS.test(f))) return [false, 'no flag CSS changed'];
  return [true, 'only the ?neu=1 CSS (and its tests/notes) changed'];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { EVENT, BASE, HEAD, REPO } = process.env;
  let result = [false, 'could not decide'];
  try {
    const real = (x) => x && !/^0+$/.test(x);
    if ((EVENT === 'pull_request' || EVENT === 'push') && real(BASE) && real(HEAD)) {
      const files = JSON.parse(execFileSync('gh', ['api', `repos/${REPO}/compare/${BASE}...${HEAD}`, '--jq', '[.files[].filename]'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
      result = decide({ event: EVENT, files });
    } else result = decide({ event: EVENT, files: [] });
  } catch (e) { result = [false, `could not decide (${String(e.message).split('\n')[0]})`]; }
  console.log(`flag_only=${result[0]}: ${result[1]}`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `flag_only=${result[0]}\n`);
}
