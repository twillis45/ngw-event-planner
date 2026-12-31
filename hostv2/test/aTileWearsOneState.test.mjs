// ONE STATE DRIVES A PLAN TILE (owner 12/30/2026: a green check stood over "Needs you"). The mark reads the tag's class and the word
// reads the same state (statusLegend tileState); "Open" and "Done" are not said in sight (tileShowsWord; owner, the same day).
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import { tileState, tileShowsWord } from '../src/statusLegend.js';

const shell = fs.readFileSync(new URL('../src/HostShellV2.jsx', import.meta.url), 'utf8');

describe('a plan tile wears one state', () => {
  test('something left before the day needs you, whatever the steps say', () => {
    for (const s of ['done', 'open', 'now']) expect(tileState(s, true)).toBe('now');
    for (const s of ['done', 'open', 'now']) expect(tileState(s, false)).toBe(s);
    expect(tileState(null, true)).toBe(null);   // a door with no status gets none
  });
  test('only "Needs you" is said in sight', () => {
    expect(['done', 'open', 'now'].filter(tileShowsWord)).toEqual(['now']);
  });
  test('the tag takes no word of its own: no caller can say one thing and mark another', () => {
    expect(shell).not.toContain('word || SHELL_STATE');
    expect(shell).not.toContain('STATUS.needs.word : null');
  });
});
