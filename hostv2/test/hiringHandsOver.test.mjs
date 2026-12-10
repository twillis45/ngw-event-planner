// ─── HIRING HANDS OVER (canvas HO3, owner 12/9/2026 "the four remaining hand-offs") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { hiringDoneCopy } from '../src/partDone.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const said = (st) => ({ confirmed: 'Locked in', booked: 'Agreed' }[st] || st);

describe("Hiring's done card", () => {
  it('names who is locked in, in the page’s own status words', () => {
    const c = hiringDoneCopy({ hired: [{ name: 'Party Rentals', status: 'confirmed' }, { name: 'Fired Up BBQ', status: 'confirmed' }], said, owed: 0, lead: { title: 'Place the chairs', reason: '' } });
    expect(c.title).toBe('Everyone you’re hiring is set.');
    expect(c.line).toBe('All 2 vendors you’re hiring are locked in. Nothing is still to pay up front.');
    expect(c.bringers.shown).toEqual([{ who: 'Party Rentals', what: 'locked in' }, { who: 'Fired Up BBQ', what: 'locked in' }]);
    expect(c.next).toEqual({ title: 'Place the chairs', reason: '' });
  });
  it('never says nothing is owed while a deposit is', () => {
    const c = hiringDoneCopy({ hired: [{ name: 'DJ Rae', status: 'confirmed' }], said, owed: 1, lead: null });
    expect(c.line).toBe('The one vendor you’re hiring is locked in.');
    expect(c.next).toBeNull();
  });
  it('shows only behind the flag, when the path is done; hands over to the plan’s next step', () => {
    const v = read('VendorsPartPage.jsx');
    expect(v).toContain("const hDone = neuIsOn() && hired.length > 0 && pathStatus(path) === 'done'");
    expect(v).toContain('guide={hDone ? <DoneCard copy={hDone} part="vendors" onBack={onBack} /> :');
    expect(read('HostShellV2.jsx')).toContain("planNext: queue[0] ? { title: titleOf(queue[0]), reason: reasonOf(queue[0]) || '' } : null,");
    expect(read('PartsKitV2.jsx')).toContain("lead: engine && (engine.lead || engine.planNext)");
  });
});
