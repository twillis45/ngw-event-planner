// ONE READER (audit batch 4, W9; review fix 9, 1/1/2027): `calledOff` is read by lib/offState; lib/calledOff writes it and
// reads her words. No screen and no other module works out on its own whether a plan is off.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const OWN = /lib[\\/](offState|calledOff)\.js$/;
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
  const p = join(dir, d.name);
  if (d.isDirectory()) return d.name === '__tests__' || d.name === 'node_modules' ? [] : files(p);
  return /\.(jsx?|mjs)$/.test(d.name) && !/\.test\./.test(d.name) ? [p] : [];
});
const at = (rel) => fileURLToPath(new URL(rel, import.meta.url));

describe('one reader says a plan is off', () => {
  it('nothing else works it out from the field', () => {
    const bad = [at('../../src'), at('../src')].flatMap(files).filter((f) => !OWN.test(f))
      // `brief.calledOff` is the server's own answer on a vendor's page.
      .filter((f) => /(!!\s*[\w.]*\.calledOff\b|[\w)\]]\??\.calledOff\s*(\?|&&|\|\||\))|Boolean\([\w.]*\.calledOff\))/.test(readFileSync(f, 'utf8').replace(/\bbrief\??\.calledOff\b/g, '')));
    expect(bad.map((f) => basename(f))).toEqual([]);
  });
});
