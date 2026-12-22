// The trip's first ask is titled "Your stay" (owner, 12/22/2026, after renders). The heading above the two choice keys asks
// "Where are you staying?", and a staycation is not going anywhere. The word is ONE table (lib/stayWords), read by the
// venue blocker; the plan row stays "Where you’re going". The why line must not describe a field the hero does not show.
import { buildAssembleRevealStages, deriveDecisionBlockers } from '../assembleRevealEngines';
import { stayWords } from '../stayWords';
import { rowVoice } from '../sectionDirectory';
import { isVenueBlocker } from '../venueBlocker';

const base = { id: 't1', date: '2027-10-10', endDate: '2027-10-13', guestEstimate: 2, totalBudget: 400 };
const venueStage = (ev) => (buildAssembleRevealStages(ev, null, null, {}) || []).find((s) => s && s.blockerType === 'venue-selection');
const venueBlocker = (ev) => (deriveDecisionBlockers(ev, null) || []).find((b) => b.type === 'venue-selection');
const LEAK = /guests?|venue|vendors|name or a street address|insurance/i;

const CELLS = [
  ['Couples Trip, no kind of place', { ...base, type: 'Couples Trip' }],
  ['Group Trip, no kind of place', { ...base, type: 'Group Trip' }],
];
const STAYCATION = { ...base, type: 'Group Trip', venueKind: 'home' };

describe('the stay words, one table', () => {
  test('a pair and a group both name the trip ask "Your stay"', () => {
    expect(stayWords(true).tripTitle).toBe('Your stay');
    expect(stayWords(false).tripTitle).toBe('Your stay');
  });
  test('the lodging cockpit keeps its own group word', () => {
    expect(stayWords(false).place).toBe('The venue');
  });
});

describe.each(CELLS)('%s', (_n, ev) => {
  test('the venue ask is titled "Your stay" and asks where you are staying', () => {
    const st = venueStage(ev);
    expect(st).toBeTruthy();
    expect(st.title).toBe('Your stay');
    expect(st.nextDecision).toBe('Where are you staying?');
  });
  test('no party word and no field that is not there, in any line it carries', () => {
    const st = venueStage(ev);
    expect([st.title, st.what, st.why, st.nextDecision].join('\n')).not.toMatch(LEAK);
    expect(venueBlocker(ev).reasoning).not.toMatch(LEAK);
  });
  test('the plan row keeps its own label', () => {
    expect(rowVoice(ev, 'venue').label).toBe('Where you’re going');
  });
});

describe('a staycation (Group Trip held at home)', () => {
  test('with no town it keeps its own ask: the hero asks for the address, so the title does too', () => {
    const st = venueStage(STAYCATION);
    expect([st.title, st.what, st.nextDecision]).toEqual(['Your address', 'Where is your place?', 'Add your address.']);
    expect([st.title, st.what, st.why, st.nextDecision].join('\n')).not.toMatch(LEAK);
    expect(venueBlocker(STAYCATION).reasoning).not.toMatch(LEAK);
  });
  test('with a town it asks nothing about the place', () => {
    expect(venueStage({ ...STAYCATION, venueCity: 'Austin', venueState: 'TX' })).toBeFalsy();
  });
});

describe('the venue ask is found by its type, not its title', () => {
  test('every title the ask wears is a venue blocker, and a title saying "venue" on another blocker is not', () => {
    [{ ...base, type: 'Group Trip' }, STAYCATION, { ...base, type: 'Birthday' }]
      .forEach((ev) => expect(isVenueBlocker(venueStage(ev))).toBe(true));
    expect(isVenueBlocker({ title: 'Venue', blockerType: 'ceremony-timing' })).toBe(false);
    expect(isVenueBlocker({ title: 'Your stay', blockerType: 'venue-selection' })).toBe(true);
    expect(isVenueBlocker(null)).toBe(false);
  });
});

test('only a trip is asked "Your stay": a Couples Shower is a party', () => {
  const st = venueStage({ ...base, type: 'Couples Shower' });
  expect(st.title).toBe('Venue');
  expect(venueBlocker({ ...base, type: 'Couples Shower' }).reasoning).toMatch(/^Venue unlocks|^Insurance/);
});

test('a party that is not a trip keeps "Venue"', () => {
  const st = venueStage({ ...base, type: 'Birthday' });
  expect(st.title).toBe('Venue');
  expect(st.what).toBe('Where is the event?');
});

test('the host shell reads the venue blocker through the one predicate, never by its title', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../../hostv2/src/HostShellV2.jsx'), 'utf8');
  expect(src).not.toMatch(/\/venue\/i\.test\(String\(b\.title/);
  expect(src).toMatch(/isVenueBlocker/);
});
