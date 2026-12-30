// ONE WRITER (owner, 12/30/2026): only lib/whoBrings.js saves a name to
// `foodOwner` or `capacityHelpers`. Every other file asks it for the patch.
// It lives in the vitest seam, where hostv2 source checks live.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ONE = 'src/lib/whoBrings.js';
// An object key, a shorthand in a patch, or an assignment/delete on the record.
const WRITES = [
  /(?<![.\w'"`])(foodOwner|capacityHelpers)\s*:(?!:)/,
  /\{\s*(\.\.\.\w+,\s*)?(foodOwner|capacityHelpers)\s*[,}]/,
  /\.(foodOwner|capacityHelpers)(\[[^\]]*\]|\.\w+)?\s*=(?!=)/,
  /delete\s+[\w.]*\.(foodOwner|capacityHelpers)/,
];
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
  const p = `${dir}/${d.name}`;
  if (d.isDirectory()) return /__tests__|__fixtures__|node_modules/.test(d.name) ? [] : walk(p);
  return /\.(js|jsx|mjs)$/.test(d.name) && !/\.test\./.test(d.name) ? [p] : [];
});
const code = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const writes = (text) => WRITES.some((re) => re.test(text));

test('the check sees each way of writing', () => {
  for (const s of ['patchEvent({ foodOwner: next })', 'patchEvent({ capacityHelpers })', 'ev.foodOwner[id] = n', 'patch.foodOwner = o', 'delete ev.capacityHelpers[k]']) {
    expect(writes(s)).toBe(true);
  }
  for (const s of ['const foodOwner = foodOwnerMap(ev)', 'ev.foodOwner === x', "['foodOwner', 'menu']"]) expect(writes(s)).toBe(false);
});

test('no other file saves to foodOwner or capacityHelpers', () => {
  const files = [...walk('src'), ...walk('hostv2/src')];
  expect(files).toContain(ONE);
  expect(files.filter((f) => f !== ONE && writes(code(f)))).toEqual([]);
});
