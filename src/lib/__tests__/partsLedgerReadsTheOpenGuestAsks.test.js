// F-R3-2 (audit R3, owner 12/15/2026 "the hero has to be honest with the rest of screen"): the strip said "Plan parts · 8 of 8"
// over "Seat your guests." and over "Nudge the 8 who haven't replied." The Guests part ('headcount') was handled the moment a
// count existed, and the ledger never read the two raises the guests part owns (seating, the reply nudge). One source: the
// ledger reads the same surface raisers the hero's queue reads, so a part with an open ask is not handled.
import { deriveEventPhaseProgress } from '../phaseProgress';
import { planPartsProgress } from '../planProgress';
import { SURFACES } from '../surfaceRegistry';

const iso = (days) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const sent = new Date(Date.now() - 12 * 86400000).toISOString();
const guest = (n, over) => ({ id: 'g' + n, name: 'Guest Number' + n, email: `g${n}@example.com`, ...over });
const base = (over = {}) => ({ id: 'e-led', type: 'Cookout', name: 'Cookout', date: iso(30), venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', vendors: [], timeline: [], budget: [], ...over });
const part = (ev, id) => planPartsProgress(deriveEventPhaseProgress(ev, new Date())).parts.find((p) => p.id === id);
const raised = (ev, id) => SURFACES.find((s) => s.id === id).raise(ev);

describe('the Guests part is not handled while its own asks are open', () => {
  const SEAT = base({ guests: [1, 2, 3].map((n) => guest(n, { rsvp: 'Yes' })) });
  const NUDGE = base({ rsvpDeadline: iso(-2), guests: [1, 2, 3, 4].map((n) => guest(n, { rsvp: 'Pending', invitedAt: sent })) });
  const CLEAN = base({ guests: [1, 2, 3].map((n) => guest(n, { rsvp: 'Yes', table: 'T1' })) });

  test('premise: the seed raises the seating ask, the nudge ask, and neither', () => {
    expect(raised(SEAT, 'seating').length).toBe(1);
    expect(raised(NUDGE, 'rsvpchase').length).toBe(1);
    expect(raised(CLEAN, 'seating').length + raised(CLEAN, 'rsvpchase').length).toBe(0);
  });
  test('an unseated confirmed guest keeps the Guests part open, and the part says why in the ask\'s own words', () => {
    const p = part(SEAT, 'headcount');
    expect(p.handled).toBe(false);
    expect(p.why).toMatch(/needs? seats?/i);
    expect(p.route).toEqual(raised(SEAT, 'seating')[0].route);
  });
  test('unanswered replies past the reply-by date keep it open, routed to the nudge', () => {
    const p = part(NUDGE, 'headcount');
    expect(p.handled).toBe(false);
    expect(p.route).toEqual({ tab: 'Guests', focusField: 'rsvp-nudge' });
  });
  test('with neither ask open the part is handled, as before', () => {
    expect(part(CLEAN, 'headcount').handled).toBe(true);
  });
  test('the open Guests part is not the ledger\'s own cue: the hero asks it as the surface raise, once', () => {
    const cue = deriveEventPhaseProgress(SEAT, new Date()).nextCue;
    expect(cue ? cue.source : null).not.toBe('headcount');
  });
});
