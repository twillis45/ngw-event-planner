// EVERY LOCAL IMPORT IN AN E2E FILE MUST EXIST (12/20/2026). topLeftBoard.spec.mjs imported ./boardKit.mjs, which a revert had deleted;
// `playwright test` with no file list aborts at load for the WHOLE suite on one missing module, and nothing else said so until a full run.
// Scans every e2e/*.mjs for line-start relative imports/re-exports and `await import('./x')`, and checks each target is a file (a path inside a comment or string is not scanned).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const E2E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'e2e');
const RE = /^[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]|^[ \t]*import\s*['"](\.{1,2}\/[^'"]+)['"]|\bawait\s+import\(\s*['"](\.{1,2}\/[^'"]+)['"]/gm;

export const missingImports = (dir, files) => {
  const out = [];
  for (const f of files) {
    const src = readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(RE)) {
      const rel = m[1] || m[2] || m[3]; const t = path.resolve(dir, rel);
      if (!(existsSync(t) && statSync(t).isFile())) out.push(`${f} imports ${rel}`);
    }
  }
  return out;
};

describe('e2e files import only modules that exist', () => {
  const files = readdirSync(E2E).filter((f) => /\.mjs$/.test(f));
  it('has e2e files to scan', () => expect(files.length).toBeGreaterThan(100));
  it('no relative import points at a missing file', () => expect(missingImports(E2E, files)).toEqual([]));
});

// NO STATIC OR DYNAMIC IMPORT OF A ROOT src/lib/*.js FROM AN E2E FILE, OR FROM ANYTHING IT STATICALLY IMPORTS (12/20/2026). The root package.json has no
// "type":"module", so Node 20 (GitHub's runner) loads src/lib/*.js as CommonJS and `import { x }` from one throws at LOAD, killing every shard
// of the WebKit full suite before a test runs. Node 22 (here) sniffs ESM and hides it. Read the file's text (fs), or loadRootLib() for a file
// with no imports of its own. .json and .mjs under src/lib are fine (always JSON / ESM). ALLOW is empty on purpose: add "file -> target" only with a reason.
const ROOT_LIB = path.resolve(E2E, '..', '..', 'src', 'lib');
const STATIC = /^[ \t]*(?:import|export)\b[^'";]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]|^[ \t]*import\s*['"](\.{1,2}\/[^'"]+)['"]/gm;
const DYNAMIC = /\bimport\(\s*['"](\.{1,2}\/[^'"]+)['"]/g;   // `await import('../../src/lib/x.js')` throws on Node 20 too, when its test runs
const ALLOW = [];
// A file under a folder whose nearest package.json says "type":"module" (src/lib/vendorAccountability/) is ESM on Node 20: exempt.
const isEsmTyped = (t) => { for (let d = path.dirname(t); d.startsWith(ROOT_LIB); d = path.dirname(d)) { const pj = path.join(d, 'package.json'); if (existsSync(pj)) return JSON.parse(readFileSync(pj, 'utf8')).type === 'module'; } return false; };

export const rootLibStaticImports = (dir, files) => {
  const out = [];
  const walk = (file, trail, seen) => {
    if (seen.has(file)) return; seen.add(file);
    const text = readFileSync(file, 'utf8');
    for (const m of [...text.matchAll(STATIC), ...text.matchAll(DYNAMIC)]) {
      const t = path.resolve(path.dirname(file), m[1] || m[2]);
      if (!(existsSync(t) && statSync(t).isFile())) continue;   // a missing file is the other guard's finding
      const chain = [...trail, path.relative(path.dirname(E2E), t)];
      if (t.startsWith(ROOT_LIB + path.sep)) { if (/\.jsx?$/.test(t) && !isEsmTyped(t)) out.push(chain.join(' -> ')); }
      else if (/\.m?js$/.test(t)) walk(t, chain, seen);
    }
  };
  // files = the top level of hostv2/e2e only; nested e2e folders are not scanned (none hold specs today).
  for (const f of files) walk(path.join(dir, f), [path.relative(path.dirname(E2E), path.join(dir, f))], new Set());
  return out.filter((c) => !ALLOW.includes(c));
};

describe('e2e files do not import a root src/lib/*.js (Node 20 loads it as CommonJS)', () => {
  it('no spec, kit or script in an e2e import chain does (static chain, or a dynamic import)', () =>
    expect(rootLibStaticImports(E2E, readdirSync(E2E).filter((f) => /\.mjs$/.test(f)))).toEqual([]));
});
