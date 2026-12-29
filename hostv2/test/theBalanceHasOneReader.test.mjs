// What a vendor is still owed has one reader, lib/vendorMoney (preview walk, 12/29/2026: $900 on Next step, $600 on the card).
// The src/lib half is in src/lib/__tests__/oneReaderPerFactPreviewWalk.test.js.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');

test('no hostv2 file works the balance out for itself', () => {
  const bad = fs.readdirSync(src).filter((f) => /\.(js|jsx)$/.test(f)).flatMap((f) => fs.readFileSync(path.join(src, f), 'utf8').split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && /\bcost(\s*\|\|\s*0\))?\s*-\s*[^;{}]*(dep\b|depositAmt|balancePaid)/i.test(l))
    .map((l) => f + ': ' + l.trim().slice(0, 100)));
  expect(bad).toEqual([]);
});
