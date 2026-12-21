#!/usr/bin/env node
// ─── THE E2E SHARD PLAN (12/21/2026) ─── the one place the shard list lives, and the one place `specs` is validated.
// Empty specs -> 36 shards, the full matrix. Set -> ONE shard that runs only those files (a targeted manual run).
// Each spec token must be exactly `e2e/<name>.spec.mjs`: the shard step expands them unquoted into the Playwright command line,
// so a flag such as `--list` or `--grep-invert=.` must never get through. Writes shards, shard_count, specs to $GITHUB_OUTPUT.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FULL = 36;
export const SPEC = /^e2e\/[A-Za-z0-9_.-]+\.spec\.mjs$/;

export function plan(raw) {
  const tokens = String(raw || '').split(/\s+/).filter(Boolean);
  const bad = tokens.filter((t) => !SPEC.test(t) || t.includes('..'));
  if (bad.length) throw new Error(`specs must each be e2e/<name>.spec.mjs; rejected: ${bad.join(' ')}`);
  const n = tokens.length ? 1 : FULL;
  return { shards: Array.from({ length: n }, (_, i) => i + 1), shardCount: n, specs: tokens.join(' ') };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const p = plan(process.env.SPECS);
    const out = `shards=${JSON.stringify(p.shards)}\nshard_count=${p.shardCount}\nspecs=${p.specs}\n`;
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out);
    console.log(out);
  } catch (e) { console.error(`::error::${e.message}`); process.exit(1); }
}
