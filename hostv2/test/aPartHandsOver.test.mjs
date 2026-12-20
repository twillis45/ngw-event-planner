// ─── A PART FINISHES, AND HANDS OVER (owner, 12/9/2026; canvas WM1) ──────────
// Behind ?neu=1, a Food page whose every step is done says what that means in
// words, names who is bringing what (from the one record, foodOwner), and
// points at the engine's next step with one key back to it. Words come only
// from the plan's state.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { bringersLine, foodDoneCopy, venueDoneCopy, moneyDoneCopy } from '../src/partDone.js';

const KIT = fs.readFileSync(path.join(__dirname, '..', 'src', 'PartsKitV2.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('a part hands over when it is done', () => {
  it('names people before counts, three at most, and says how many more', () => {
    const rows = [{ broughtBy: 'Aunt Dee', short: 'Potato salad' }, { broughtBy: 'Rae', item: 'Baked beans' },
      { broughtBy: 'Jordan', short: 'Cornbread' }, { broughtBy: 'Sam', short: 'Slaw' }, { broughtBy: '', short: 'Pudding' }];
    expect(bringersLine(rows)).toEqual({ shown: [{ who: 'Aunt Dee', what: 'potato salad' }, { who: 'Rae', what: 'baked beans' }, { who: 'Jordan', what: 'cornbread' }], more: 1 });
  });
  it('says only what the plan holds', () => {
    expect(foodDoneCopy({ s: { lines: 45, bought: 45 }, rows: [], lead: null }).line).toBe('Every step is done, and everything on the list is bought.');
    expect(foodDoneCopy({ s: { lines: 45, bought: 40 }, rows: [], lead: null }).line).toBe('Every step is done.');
    expect(foodDoneCopy({ s: { noKitchen: true }, rows: [], lead: null }).line).toMatch(/eaten out/);
    expect(foodDoneCopy({ s: {}, rows: [], lead: { title: 'Place the chairs', reason: 'Party Rentals at noon' } }).next).toEqual({ title: 'Place the chairs', reason: 'Party Rentals at noon' });
    expect(foodDoneCopy({ s: {}, rows: [], lead: null }).next).toBeNull();
  });
  it('Venue and Money say only what they hold', () => {
    expect(venueDoneCopy({ s: { vf: { name: 'The backyard', isHome: true } }, lead: null }).line).toBe('The backyard is set, and there’s nothing to book. Invites, maps and the weather read from it.');
    expect(venueDoneCopy({ s: { vf: { name: 'Elm Hall' }, booked: true }, lead: null }).line).toMatch(/^Elm Hall is set and booked\./);
    expect(moneyDoneCopy({ s: { owed: 0 }, lead: null }).line).toBe('Nothing is owed to a vendor.');
    expect(moneyDoneCopy({ s: { owed: 250 }, lead: null }).line).toBe('Every step is done.');
    expect(moneyDoneCopy({ s: { owed: 0, isSet: true, expected: 396, spent: 0, mf: { planned: 400, expected: 396, spent: 0, committed: 0 } }, lead: null }).line).toContain('covers what it should cost');
  });
  it('shows only behind the flag, only when every step is done', () => {
    expect(KIT).toContain("neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? foodDoneCopy(");
    expect(KIT).toContain("neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? venueDoneCopy(");
    expect(KIT).toContain("neuIsOn() && !s.qs.length && pathStatus(path) === 'done' ? moneyDoneCopy(");
    expect(KIT).toContain('lead={handoff || lead}');
    // The card lives in DoneCard.jsx (#587).
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'DoneCard.jsx'), 'utf8')).toContain('>Back to your next step</button>');
  });
  it('one light: the key back is the lit one; the dot blooms once and is still under reduced motion', () => {
    expect(NEU).toContain('.neu-handoff-go{');
    expect(NEU).toContain('box-shadow:var(--neu-lit); cursor:pointer; }');
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){ .neu-handoff-dot{ animation:none; } }');
  });
});
