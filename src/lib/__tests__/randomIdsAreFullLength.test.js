// ─── THE CLASS: A RANDOM ID SHORTER THAN ITS SLICE ─────────────────────────
//
// `Math.random().toString(36).slice(2, N)` does NOT always return N - 2 chars.
// The fraction can have fewer base-36 digits than the slice asks for: 0.5 is
// "0.i", 0.25 is "0.9". CI caught it on 12/4/2026 — the csvParsers test
// expected an 8-char id and got "abnw6em" (7). The same idiom sat in about 30
// places across both shells.
//
// The fix lives at ONE source, randomId(n) in src/lib/eventIds.js. This file
// holds it there two ways: the helper is exercised against the exact inputs
// that broke the idiom, and a sweep fails on any raw idiom left in source.
import fs from 'fs';
import path from 'path';
import { randomId, mintEventId } from '../eventIds';

const ROOT = path.join(__dirname, '..', '..', '..');

describe('randomId(n) always returns exactly n chars of [a-z0-9]', () => {
  const realCrypto = globalThis.crypto;
  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(globalThis, 'crypto', { value: realCrypto, configurable: true, writable: true });
  });

  const lengths = [4, 5, 6, 7, 8, 10, 12];

  test('with crypto available, 10,000 calls are all full length', () => {
    for (let i = 0; i < 10000; i++) {
      const n = lengths[i % lengths.length];
      expect(randomId(n)).toMatch(new RegExp(`^[a-z0-9]{${n}}$`));
    }
  });

  test('without crypto, short-fraction Math.random values still give full length', () => {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
    // 0.5 -> "0.i" and 0.25 -> "0.9": the inputs that make the old idiom short.
    const shortFractions = [0.5, 0.25, 0, 0.125, 0.75];
    let k = 0;
    jest.spyOn(Math, 'random').mockImplementation(() => shortFractions[k++ % shortFractions.length]);
    for (let i = 0; i < 10000; i++) {
      const n = lengths[i % lengths.length];
      expect(randomId(n)).toMatch(new RegExp(`^[a-z0-9]{${n}}$`));
    }
  });

  test('a minted event id keeps its 6-char random tail under the same inputs', () => {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(mintEventId()).toMatch(/^cust-[a-z0-9]+-[a-z0-9]{6}$/);
  });
});

// ── THE SWEEP ───────────────────────────────────────────────────────────────
// A claim about the CONTENTS of the repo ("no file uses the short idiom"), so
// reading the files is the direct evidence, not a proxy for behavior.
//
// This sweep covers the shared src/ tree only. The host shell's own source is
// swept by its vitest seam, hostv2/test/randomIdsAreFullLength.test.mjs.
const IDIOM = /Math\.random\(\)\.toString\(36\)\.(slice|substr|substring)\(/;

// src/App.js is the FROZEN legacy CRA shell (A1 freeze 2026-07-16): only
// security and data-loss fixes may touch it, and it is scheduled for deletion
// post-Sprint-2. Its copies of the idiom are left in place on purpose.
const FROZEN = new Set([path.join(ROOT, 'src', 'App.js')]);

const walk = (d, out = []) => {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '__tests__' || e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|jsx|mjs|ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
};

describe('no raw Math.random().toString(36).slice ids in src/', () => {
  test('every random id goes through randomId(n)', () => {
    const files = walk(path.join(ROOT, 'src')).filter((f) => !FROZEN.has(f));
    // A sweep that read nothing would pass forever.
    expect(files.length).toBeGreaterThan(100);
    const hits = [];
    for (const f of files) {
      fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
        if (IDIOM.test(line)) hits.push(`${path.relative(ROOT, f)}:${i + 1}: ${line.trim()}`);
      });
    }
    if (hits.length) {
      throw new Error(
        `${hits.length} raw Math.random().toString(36) slice(s). They can return fewer chars\n`
        + 'than asked for. Use randomId(n) from src/lib/eventIds.js instead.\n\n'
        + hits.join('\n'),
      );
    }
  });
});
