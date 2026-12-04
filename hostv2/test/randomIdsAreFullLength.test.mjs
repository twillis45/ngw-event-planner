// ─── NO SHORT RANDOM IDS IN THE HOST SHELL (12/4/2026) ──────────────────────
//
// `Math.random().toString(36).slice(2, N)` can return fewer than N - 2 chars:
// the fraction can have fewer base-36 digits (0.5 prints "0.i"). CI caught it
// in csvParsers, where an 8-char id came back as 7. Every random id now goes
// through randomId(n) in src/lib/eventIds.js, which always returns n chars.
//
// The shared src/ tree is swept, and randomId itself unit-tested, by
// src/lib/__tests__/randomIdsAreFullLength.test.js. This file sweeps the host
// shell's own source, so a raw copy cannot come back here either.
import { describe, test, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOSTV2 = fileURLToPath(new URL('..', import.meta.url));
const IDIOM = /Math\.random\(\)\.toString\(36\)\.(slice|substr|substring)\(/;

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (n === 'node_modules' || n === '__tests__') return [];
  if (statSync(p).isDirectory()) return walk(p);
  return /\.(js|jsx|mjs|ts|tsx)$/.test(n) ? [p] : [];
});

describe('no raw Math.random().toString(36).slice ids in hostv2/src', () => {
  test('every random id goes through randomId(n)', () => {
    const files = walk(join(HOSTV2, 'src'));
    // A sweep that read nothing would pass forever.
    expect(files.length).toBeGreaterThan(20);
    const hits = [];
    for (const f of files) {
      readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (IDIOM.test(line)) hits.push(`${relative(HOSTV2, f)}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits, 'use randomId(n) from @app/lib/eventIds instead').toEqual([]);
  });
});
