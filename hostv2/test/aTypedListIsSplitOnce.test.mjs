// A guest's words and typed needs lists are split in one place (src/lib/splitList), which never cuts inside brackets
// (owner's iPad, 12/26/2026). The same guard for src/lib is in jest (aGuestsWordsAreNotAnAllergy).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const BY_HAND = /\b(needs|plusOneNeeds|allergies|po)\b\)?(\s\|\|\s'')?\)?\.split\(/;

describe('no hostv2 reader splits a needs or allergies string by hand', () => {
  it('every one goes through splitList', () => {
    expect(BY_HAND.test("String(r.needs || '').split(',')")).toBe(true);   // the shape the guard exists for
    const bad = fs.readdirSync(SRC, { recursive: true }).map(String).filter((f) => /\.(js|jsx)$/.test(f))
      .flatMap((f) => fs.readFileSync(path.join(SRC, f), 'utf8').split('\n').filter((l) => BY_HAND.test(l)).map((l) => f + ': ' + l.trim()));
    expect(bad).toEqual([]);
  });
});

// And the " allergy" suffix is added in one place (lib/dietRows needLabel), across src and hostv2/src. App.js is frozen.
const SUFFIX = /(\+\s*['"`] ?|\}\s?)allergy\b/i;
describe('no reader adds " allergy" to a guest’s entry by hand', () => {
  it('only lib/dietRows does', () => {
    expect(SUFFIX.test("out.push(a + ' allergy');")).toBe(true);
    expect(SUFFIX.test('`${item} allergy`')).toBe(true);
    const bad = [SRC, path.join(SRC, '..', '..', 'src')].flatMap((dir) => fs.readdirSync(dir, { recursive: true }).map(String)
      .filter((f) => /\.(js|jsx)$/.test(f) && !/__tests__|\.test\.|^App\.js$|^lib[\\/]dietRows\.js$/.test(f))
      .flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter((l) => SUFFIX.test(l) && !/^\s*(\/\/|\*)/.test(l)).map((l) => f + ': ' + l.trim())));
    expect(bad).toEqual([]);
  });
});
