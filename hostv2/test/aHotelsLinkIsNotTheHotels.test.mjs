// ─── A LINK TO THE RESULTS IS NOT THE RESULTS (owner 12/9/2026 10:35 PM: a pasted Google Hotels link read "couldn't find any hotels") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'LodgingCockpit.jsx'), 'utf8');

describe('a pasted hotels link says what to do, in the phone’s own steps', () => {
  it('a bare link to a hotels page is named as a link, never opened', () => {
    expect(SRC).toContain('That’s the link to the hotels, not the hotels — I don’t open links. Open it, press and hold on the list, tap Select all, then Copy, and paste here.');
    expect(SRC).toContain('That’s the link to the hotels, not the hotels — I don’t open links. Open it, press ⌘A then ⌘C on the list, and paste here.');
  });
  it('a phone is never told to press ⌘A', () => {
    expect(SRC).toContain('I couldn’t find any hotels on that page — press and hold on the list, tap Select all, then Copy, and paste it again.');
  });
});
