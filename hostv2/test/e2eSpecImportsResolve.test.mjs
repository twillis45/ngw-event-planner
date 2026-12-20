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
