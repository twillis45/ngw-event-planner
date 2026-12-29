// REVIEW ROUND 2, item 18 (12/29/2026). "not booked yet" became a part of the money bar, and Your money's page bar
// had no color for it, so a chosen stay looked like room left. Every bar draws every part, from one shared value.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

describe('the "not booked yet" part has a color on every money bar', () => {
  for (const f of ['guestsKitSkin.css', 'neu-states.css']) {
    it(f + ' colors .partbar .notBooked', () => {
      expect(read(f)).toMatch(/\.partbar \.notBooked\s*\{\s*background:\s*var\(--money-not-booked\)/);
    });
  }
  it('the value is defined once and the sheet’s bar reads it', () => {
    const all = ['guestsKitSkin.css', 'neu-states.css'].map(read).join('\n');
    expect(all.match(/--money-not-booked\s*:/g)).toHaveLength(1);
    expect(read('HostShellV2.jsx')).toContain("notBooked: 'var(--money-not-booked)'");
  });
});
