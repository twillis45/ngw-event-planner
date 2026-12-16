// ─── THE TRIP-COPY LEAKS, FIXED AT THEIR SOURCES (tripCopyLeak, 12/16/2026) ───
// e2e/tripCopyLeak.spec.mjs walks the screens; this file asks the SOURCES the walk found, so a leak fails here in a second, by name, before a build.
// The banned list is the spec's own (e2e/tripCopyTerms.json): one list, two readers.
// Leaked before: Couples 1440 "your vendors" (Calendar), "A vendor you booked cancels" (Risks), "guest" in "Answer the 3 guest questions" (Who's going key);
// Couples 390 "Guests" (Today tile, on every screen under a page), "If a vendor you booked" (Today risk line); Group 1440/390 "Seat your guests",
// "N confirmed guests still need seats", "Space, seats" (the Helpers & gear page), "Final headcount still not locked", "party house", "Open the guests", "Who sits where" (a Tables row).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { playbookRisks } from '@app/lib/playbooks';
import { SURFACES } from '@app/lib/surfaceRegistry';
import { spacePathState } from '@app/lib/partPathsB';
import { tripWords } from '@app/lib/tripCopy';
import { guestAskKey } from '../src/partPathFor.js';
import { meaningPart } from '../src/MeaningPartPage.jsx';

const TERMS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'e2e', 'tripCopyTerms.json'), 'utf8'));
const leaks = (kind, text) => TERMS.banned.filter((b) => b.kinds.includes(kind)).filter((b) => new RegExp(b.re, 'i').test(text)).map((b) => b.id);
const trip = (type, extra) => ({
  id: 't1', type, isDestination: true, date: '2027-06-04', endDate: '2027-06-07', guestMode: type === 'Couples Trip' ? 'count' : 'list', guestEstimate: 8,
  vendors: [{ id: 'v1', name: 'Husk dinner', category: 'Restaurant', status: 'Booked' }],
  guests: type === 'Couples Trip' ? [] : Array.from({ length: 5 }, (_, i) => ({ id: 'g' + i, name: 'Person ' + i, rsvp: 'Yes' })),
  foodChoices: {}, timeline: [], budget: [], ...extra,
});
const KINDS = [['Couples Trip', 'pair'], ['Group Trip', 'group']];

describe('risks: every risk a trip shows is worded for a trip', () => {
  for (const [type, kind] of KINDS) {
    it(`${type}: no banned term in any risk's trigger or fix`, () => {
      const ev = trip(type, { stayType: 'rental', outdoors: true });
      const risks = (playbookRisks(ev) || {}).items || [];
      expect(risks.length).toBeGreaterThan(0);
      const bad = risks.flatMap((r) => leaks(kind, r.trigger + ' | ' + r.mitigation).map((id) => `${r.id}: ${id}`));
      expect(bad).toEqual([]);
    });
  }
  it('a party keeps its own words for the same shared rows', () => {
    const party = { id: 'p1', type: 'Birthday Party', date: '2027-06-04', guestCount: 20, vendors: [{ id: 'v1', name: 'Sam DJ', category: 'DJ', status: 'Booked' }], guests: [], foodChoices: {}, timeline: [], budget: [] };
    const text = ((playbookRisks(party) || {}).items || []).map((r) => r.trigger).join(' | ');
    expect(text).toMatch(/A vendor you booked cancels/);
  });
  it('the locked-headcount risk still retires on a locked count, in the trip words too', () => {
    const open = ((playbookRisks(trip('Group Trip', {})) || {}).items || []).some((r) => r.id === 'r_common_headcount');
    const locked = ((playbookRisks(trip('Group Trip', { guestCountLocked: true })) || {}).items || []).some((r) => r.id === 'r_common_headcount');
    expect(open).toBe(true);
    expect(locked).toBe(false);
  });
});

describe('a trip has no floor plan, so nothing raises or lists one', () => {
  it('the seating surface raises nothing for a Group Trip with five yes guests unseated, and still raises for a party', () => {
    const seating = SURFACES.find((s) => s.id === 'seating');
    expect(seating.raise(trip('Group Trip', {}))).toEqual([]);
    const party = { id: 'p1', type: 'Birthday Party', date: '2999-06-04', guestMode: 'list', guests: Array.from({ length: 5 }, (_, i) => ({ id: 'g' + i, name: 'Person ' + i, rsvp: 'Yes' })), foodChoices: {}, timeline: [], budget: [] };
    expect(seating.raise(party).length).toBeGreaterThan(0);
  });
  it('the Helpers & gear page has no Tables step on a trip', () => {
    const seat = { tableCount: 2 };
    expect(spacePathState(trip('Group Trip', {}), { guests: 8, seating: seat }).tables).toBeNull();
    expect(spacePathState({ id: 'p1', type: 'Birthday Party' }, { guests: 8, seating: seat }).tables).not.toBeNull();
  });
});

describe('the words a trip reads from the one table', () => {
  for (const [type, kind] of KINDS) {
    it(`${type}: the guest-question key, the Messages link and the Calendar source line are clean`, () => {
      const ev = trip(type, {});
      const w = tripWords(ev);
      const lines = [guestAskKey(1, ev), guestAskKey(3, ev), w.openGuests, w.calendarSource, w.calendarSourceShort];
      expect(lines.flatMap((l) => leaks(kind, l))).toEqual([]);
    });
  }
  it('a party keeps "Answer the 3 guest questions"', () => expect(guestAskKey(3, { type: 'Birthday Party' })).toBe('Answer the 3 guest questions'));
});

describe('Make it yours (the "meaning" door) asks for the hashtag in the trip words', () => {
  // Couples 1440 walk, 12/16/2026: door-meaning said "What should guests tag?" (guests-pair).
  for (const [type, kind] of KINDS) {
    it(`${type}: every question and label on the door is clean for a ${kind}`, () => {
      const ev = trip(type, {});
      const text = meaningPart({}, ev, true).steps.flatMap((st) => [st.label, st.ask && st.ask()]).filter(Boolean).join(' | ');
      expect(leaks(kind, text)).toEqual([]);
    });
  }
  it('a party keeps "What should guests tag?"', () => {
    const st = meaningPart({}, { type: 'Birthday Party' }, true).steps.find((x) => x.k === 'tag');
    expect(st.ask()).toBe('What should guests tag?');
  });
});
