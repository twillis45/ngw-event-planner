// An amount she paid is written in ONE place (lib/shoppingSpent paidEdit, built in lib/statusBasis, so the tick cannot be left out; GALAXY-DIAG section 1,
// 12/28/2026). A source check: nothing else in the host's code writes `foodReal: true`. Behavior: src/lib/__tests__/aPaidItemIsBought.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from 'vitest';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const writes = /foodReal\??:[^\n]{0,80}?\]:\s*true|\breal(?:Next)?\[[^\]\n]+\]\s*=\s*true/;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]));

test('only the paid-amount builder writes an amount as paid', () => {
  const bad = ['src/lib', 'src/guestsKit', 'hostv2/src'].flatMap((d) => walk(path.join(root, d)))
    .filter((f) => /\.(js|jsx|mjs)$/.test(f) && !f.endsWith('shoppingSpent.js') && !f.endsWith('statusBasis.js') && !f.endsWith('.test.js') && writes.test(fs.readFileSync(f, 'utf8')));
  expect(bad.map((f) => path.relative(root, f))).toEqual([]);
});
