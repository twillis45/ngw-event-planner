// ─── A HELPER MESSAGE SAYS EACH THING ONCE (owner live check, 12/5/2026, D9) ──
//
// The owner's helper message, on a copied plan, read:
//   "Quick confirm for Spring Fling (copy)
//
//    Hi Jordan — quick check-in for Spring Fling (copy) (Saturday, December 20)."
// "(copy)" twice, the event's name twice, and two parentheses back to back.
//
// The class: a message to a helper names the event in its subject line AND in
// its opening line, and the shell shows the two joined (HostShellV2 openDraft /
// startHelperMessages: [subject, body].filter(Boolean).join('\n\n')). Every
// composer of a message to a helper is swept here, as the host sees it:
//   · draftHelperMessage — "Draft helper messages" and "Send Jordan their job" (one per helper; the one composer
//                          since 12/18/2026, with and without the confirm link)
//   · draftHelperBrief   — "Draft everyone's part today" (The Day)
import { draftHelperMessage, draftHelperBrief } from '../doItForMe';
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-11-01T12:00:00.000Z');
jest.useFakeTimers().setSystemTime(new Date('2026-11-01T12:00:00.000Z'));   // some drafts are written as the file loads

const NAME = 'Spring Fling (copy)';
const EVENT = {
  id: 'ev-copy-1', name: NAME, type: 'Birthday', date: '2026-12-20', time: '18:00',
  venue: 'Rosewood Hall', venueAddress: '12 Elm St', venueCity: 'Bowie', venueState: 'MD', venueZip: '20715',
  guests: [{ id: 'g-1', name: 'Jordan Lee', email: 'jordan@example.com', phone: '555-0142' }],
  ros: [
    { time: '17:00', segment: 'Set up the tables', owner: 'Jordan Lee' },
    { time: '18:00', segment: 'Greet guests', owner: 'You' },
  ],
};
const PROFILE = { name: 'Maggie Park' };
const HELPER = { id: 'g-1', guestId: 'g-1', name: 'Jordan Lee', role: 'task' };
const RESP = [{ helperId: 'g-1', label: 'Set up the tables', itemType: 'task' }];
const LINK = 'https://example.com/hostv2/?helper=abc';

// The shell's one join for a draft (HostShellV2 openDraft and startHelperMessages).
const shown = (d) => (typeof d === 'string' ? d : [d.subject, d.body].filter(Boolean).join('\n\n'));
const count = (text, needle) => text.split(needle).length - 1;

const COMPOSERS = {
  'draftHelperMessage (Draft helper messages, no link)': () => draftHelperMessage(EVENT, PROFILE, HELPER, { responsibilities: RESP, dayRows: [] }),
  'draftHelperMessage (Send Jordan their job, with the link)': () => draftHelperMessage(EVENT, PROFILE, HELPER, { responsibilities: RESP, dayRows: [], link: LINK }),
  'draftHelperBrief (Draft everyone’s part today)': () => draftHelperBrief(EVENT, PROFILE),
};

describe.each(Object.entries(COMPOSERS))('%s', (_label, make) => {
  const text = shown(make());

  test('the message is written', () => {
    expect(text.trim().length).toBeGreaterThan(0);
  });
  test('names the event once', () => {
    expect(count(text, NAME)).toBe(1);
  });
  test('says "(copy)" once', () => {
    expect(count(text, '(copy)')).toBe(1);
  });
  test('its parentheses are balanced, and never two in a row', () => {
    let depth = 0;
    for (const ch of text) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth -= 1;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
    expect(text).not.toMatch(/\)\s*\(/);
    expect(text).not.toMatch(/\(\(|\)\)/);
  });
});

describe('the date is still said, once', () => {
  test.each(Object.entries(COMPOSERS))('%s', (_label, make) => {
    expect(count(shown(make()), 'December 20')).toBe(1);
  });
});
