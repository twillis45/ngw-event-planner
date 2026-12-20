// ─── GUESTS HAND OVER (canvas HO2, owner 12/9/2026 "the four remaining hand-offs") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { guestsDoneCopy } from '../src/partDone.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const g = (name, rsvp) => ({ id: name, name, rsvp });

describe("Guests' done card", () => {
  it('names who is coming from the replies, and how many more said yes', () => {
    const ev = { guests: [g('Sam Price', 'yes'), g('Bo Chen', 'yes'), g('Ann Lee', 'no'), g('Cy Ott', 'yes'), g('Di Ray', 'yes')] };
    const c = guestsDoneCopy({ ev, locked: 7, lead: { title: 'Plan the menu', reason: 'The amounts follow the count' } });
    expect(c.title).toBe('That’s the count.');
    expect(c.line).toBe('Locked at 7. Food and seats plan for 7 now.');
    expect(c.bringers.shown).toEqual([{ who: 'Sam', what: 'coming' }, { who: 'Bo', what: 'coming' }]);
    expect(c.bringers.more).toBe(2);
    expect(c.bringers.moreWord).toBe('more said yes');
    expect(c.next).toEqual({ title: 'Plan the menu', reason: 'The amounts follow the count' });
  });
  it('says nothing it does not hold: no names, no next step', () => {
    const c = guestsDoneCopy({ ev: { guests: [] }, locked: 12, lead: null });
    expect(c.bringers.shown).toEqual([]);
    expect(c.next).toBe(null);
  });
  it('shows only behind the flag, on the Guests page, once the count is locked', () => {
    const shell = read('hostv2/src/HostShellV2.jsx');
    expect(shell).toContain("handoff={neuMode && guestsKitPage === 'guests' ? (() => {");
    expect(shell).toContain('<DoneCard copy={guestsDoneCopy({ ev: event, locked, lead })} part="guests" onBack={closeSheet} />');
    expect(read('src/guestsKit/GuestsPage.jsx')).toContain('{locked > 0 && !qs.length && handoff}');
    expect(read('hostv2/src/GuestsKitV2.jsx')).toContain('handoff={handoff} />}');
  });
});
