// What a vendor is still owed has one reader, lib/vendorMoney (preview walk, 12/29/2026: $900 on Next step, $600 on the card).
// The src/lib half is in src/lib/__tests__/reviewFaultsSecondPass.test.js, with the same pattern.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HAND_MATH = /\bcost\b[^;{}:=?]*?-(?![>-])[^;{}:]*?(\bdep\b|depositAmt)|\bcost\b[^;{}]*?-\s*[^;{}:]*balancePaid|outstanding balance[^;]*\.cost/i;
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : /\.(js|jsx)$/.test(e.name) ? [d + '/' + e.name] : []));
const code = (f) => fs.readFileSync(path.join(root, f), 'utf8').split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l));
const found = (re) => walk('src').flatMap((f) => code(f).filter(([, l]) => re(l)).map(([n, l]) => `${f}:${n} ${l.trim().slice(0, 90)}`));

test('no file of the shell works the balance out for itself', () => {
  expect(found((l) => HAND_MATH.test(l))).toEqual([]);
});
test('no screen of the shell asks only whether it was marked paid', () => {
  expect(found((l) => /pay(DueDate|Days)\b/.test(l) && /![\w.]*balancePaid/.test(l))).toEqual([]);
});
test('no file of the shell reads the typed guest number past the one reader', () => {
  expect(found((l) => /guestCount\)?\)?\s*\|\|\s*[\w()?.]*guestEstimate/.test(l))).toEqual([]);
});
