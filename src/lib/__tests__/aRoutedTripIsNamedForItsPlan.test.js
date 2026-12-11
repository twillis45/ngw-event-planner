// ─── THE NAME FOLLOWS THE ROUTE (owner review, 12/10/2026) ────────────────────
// "couples trip for 8" saves type Group Trip (a plan declared for two sends more
// than two people to Group Trip: meta.moreThanTwoGoTo) but the default name came
// from the sentence's opening words, "Couples Trip", so the card read Couples Trip
// over a "trip with friends" plan. The default name now stands down when routing
// moved the type away from the one the sentence named (parsed.typeRoutedFrom); a
// name the host gave (who it is for, or a possessive "Dana and Mike's …") is
// theirs and is never touched. Fixed in one place, eventNameFrom, read by creation.
import { parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { eventNameFrom } from '../eventName';

const NOW = new Date('2026-12-10T15:00:00Z');
const make = (text, said = {}) => {
  const parsed = parseSmartEventText(text);
  return { parsed, ev: eventFromSentence({ text, parsed, said, id: 'p1', rsvpCode: 'R'.repeat(22), now: NOW }) };
};

describe('a pair plan routed to the group plan', () => {
  test('"couples trip for 8" is a Group Trip named Group Trip, not Couples Trip', () => {
    const { parsed, ev } = make('couples trip for 8');
    expect(ev.type).toBe('Group Trip');
    expect(parsed.typeRoutedFrom).toBe('Couples Trip');
    expect(ev.name).toBe('Group Trip');
  });
  test('a pair count and the plain pair sentence are untouched', () => {
    const a = make('Couples trip to Lisbon for me and my wife');
    expect(a.ev.type).toBe('Couples Trip');
    expect(a.parsed.typeRoutedFrom).toBeFalsy();
    expect(a.ev.name).toBe('Couples Trip');
    expect(make('couples trip for 2').ev.name).toBe('Couples Trip');
  });
  test('a name the host typed is never overwritten', () => {
    // who it is for (the host's own field)
    expect(make('couples trip for 8', { fName: 'Dana and Mike' }).ev.name).toBe('Dana and Mike’s Group Trip');
    // a possessive in the sentence says whose it is
    expect(make('Dana and Mike\'s couples trip for 8 in March').ev.name).toBe('Dana and Mike’s Group Trip');
    // the host puts the type back: the sentence's own words name it again
    expect(make('couples trip for 8', { fType: 'Couples Trip' }).ev.name).toBe('Couples Trip');
  });
  test('eventNameFrom: the stale phrase is dropped, the rest of the ladder is intact', () => {
    expect(eventNameFrom({ sentence: 'couples trip for 8', milestoneName: 'Group Trip', phraseIsStale: true })).toEqual({ name: 'Group Trip', placeholder: true });
    expect(eventNameFrom({ sentence: 'couples trip for 8', milestoneName: 'Group Trip' }).name).toBe('Couples Trip');
    expect(eventNameFrom({ sentence: 'couples trip for 8', honoree: 'Ana', milestoneName: 'Group Trip', phraseIsStale: true }).name).toBe('Ana’s Group Trip');
  });
  test('a Group Trip the host named as one keeps its name', () => {
    expect(make('girls trip to Austin in March').ev.name).toBe('Girls Trip');
  });
});
