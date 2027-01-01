// 2.17 (wave 3 batch 6): both looks of the After page head a mourning gathering "Afterward.", never "How it landed."
import { test, expect } from 'vitest';
import fs from 'node:fs';

const src = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n');

test('every After heading that says "How it landed." first checks for a mourning gathering', () => {
  const bare = ['AfterPage.jsx', 'NeuAfterPage.jsx'].flatMap((f) => src(f)
    .filter((l) => l.includes("'How it landed.'") && !/solemn|isSolemnEvent/i.test(l)).map((l) => `${f}: ${l.trim()}`));
  expect(bare).toEqual([]);
});
