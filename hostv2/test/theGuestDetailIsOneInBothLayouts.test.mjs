// ─── THE PAIR'S GUEST PANE SAYS WHAT THE SHEET SAYS (owner 12/25/2026: "go with recommendations", the missing reply line on wide screens) ───
// The phone's sheet and the wide pair's right plate draw one guest with the same GuestDetail. The depth-look branch holds the reply keys and
// the +1 row ("Coming · name not given"); the pair once called GuestDetail without it, so a tablet or desktop had no reply line.
// The browser spec e2e/neuOneGuest proves it on screen at every width; this pins the relationship in the source: every GuestDetail call
// that is drawn in the depth look takes its `neu` from the one reader, and the line's wording is written once.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'guestsKit', 'GuestsPage.jsx'), 'utf8');

describe('the guest pane in the sheet and in the pair', () => {
  it('every GuestDetail drawn with the pair or the sheet gets neu from one reader', () => {
    const calls = src.match(/<GuestDetail\b.*?\/>/g) || [];
    const fed = calls.filter((c) => /neu=\{neuGuestOn\(host\)\}/.test(c));
    expect(calls.length).toBeGreaterThanOrEqual(4);
    expect(fed.length, "every width").toBe(calls.length);
    expect(src.match(/export const neuGuestOn\b/g)).toHaveLength(1);
    expect(src).not.toMatch(/neu=\{!!\(host && host\.neuGuests\)\}/);
  });
  it('the +1 reply line is worded once', () => {
    expect(src.match(/Coming · name not given/g)).toHaveLength(1);
  });
});
