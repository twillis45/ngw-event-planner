// The pasted-lodging list has no check marks: a place is tapped to leave it out (owner 12/28/2026), so no line says "untick".
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'LodgingCockpit.jsx'), 'utf8').replace(/\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ');

test('the pasted list says to tap a place to leave it out, with the count from the paste', () => {
  expect(SRC).toContain('{staged.cands.length} found, best fit for this party first. Tap any place you don’t want to leave it out.');
});
test('the long-list note says leave out, not untick', () => {
  expect(SRC).toContain('leave out enough to get down to {UNFURL_MAX} or fewer of those and you get those facts for the ones you keep.');
  expect(SRC).not.toMatch(/untick/i);
});
