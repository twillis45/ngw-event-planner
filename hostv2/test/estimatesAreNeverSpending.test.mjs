// No surface words an overspend as "spending", or says the budget is "not
// spoken for" (owner 12/25/2026). The words are lib/budgetCopy
// expectedOverClause; behavior is in src/lib/__tests__/estimatesAreNotSpending.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.name === '__tests__' || e.name === 'node_modules') return [];
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return walk(p);
  return /\.jsx?$/.test(e.name) ? [p] : [];
});

test('no quoted line says "spending is … over" or "isn’t spoken for"', () => {
  const files = ['src/lib', 'hostv2/src'].flatMap((d) => walk(path.join(REPO, d)));
  expect(files.length).toBeGreaterThan(100);
  const hits = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l) && /[`'"][^`'"]*(spending is\b.*\b(over|past)\b|isn.t spoken for)/i.test(l))
    .map((l) => `${path.basename(f)}: ${l.trim()}`));
  expect(hits).toEqual([]);
});
