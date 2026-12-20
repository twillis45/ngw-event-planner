// The plan-door labels, read from src/lib/sectionDirectory.js's TEXT. Its own file so an e2e spec can read them without importing
// singleSourceCensus.mjs, which imports root src/lib/statusBasis.js (ESM syntax, CJS-typed on Node 20: dies at load there).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function sectionLabels() {
  const s = fs.readFileSync(path.join(REPO, 'src/lib/sectionDirectory.js'), 'utf8');
  const labels = [...s.matchAll(/\{ k: '[a-z]+', label: '([^']+)'/g)].map((m) => m[1]);
  return [...new Set(labels)];
}
