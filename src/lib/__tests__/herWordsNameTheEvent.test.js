// ─── HER WORDS NAME THE EVENT (owner ruling, 11/24/2026) ─────────────────────
//
// "Aunt Rosa's Thanksgiving Dinner for 14…" was saved as "Aunt Rosa’s
// Thanksgiving Hosting": the honoree plus the playbook's type, not what she
// called it. When her sentence opens with what the event is called, whose it
// is and the occasion, that phrase is the name, title-cased, her apostrophe as
// she typed it. The type is the fallback only when she gives no name.
//
// A census over phrasings across event types, named and unnamed, read the way
// creation reads them (HostShellV2 assemble: parseSmartEventText, then
// eventNameFrom with occasionShortName of the type). Made-up names only.
import { parseSmartEventText } from '../smartParseEvent';
import { eventNameFrom } from '../eventName';
import { occasionShortName } from '../occasionWords';

const nameOf = (s) => {
  const p = parseSmartEventText(s);
  return eventNameFrom({ sentence: s, honoree: p.honoree, hostName: p.hostName, milestoneName: occasionShortName(p.type) });
};

const NAMED = [
  ["Aunt Rosa's Thanksgiving Dinner for 14 on 11/26 at 3pm", "Aunt Rosa's Thanksgiving Dinner"],
  ['Aunt Rosa’s Thanksgiving Dinner for 14 on 11/26 at 3pm', 'Aunt Rosa’s Thanksgiving Dinner'],
  ["aunt rosa's thanksgiving dinner for 14", "Aunt Rosa's Thanksgiving Dinner"],
  ["Jordan's graduation party for 30 on June 6", "Jordan's Graduation Party"],
  ["Maya's baby shower for 20 on 3/14", "Maya's Baby Shower"],
  ['Dad’s retirement party for 40 on 5/1', 'Dad’s Retirement Party'],
  ["Grandpa's birthday dinner for 12 on 4/2", "Grandpa's Birthday Dinner"],
  ["The Reyes Family Reunion for 60 on 7/4", 'Reyes Family Reunion'],
  // whose + an occasion that has its own possessive (the phrase is five words at most, so "Party" is where it stops)
  ["Aunt Rosa's New Year's Eve Party for 40 on 12/31", "Aunt Rosa's New Year's Eve"],
];

const UNNAMED = [
  // Her words name the occasion but not whose: the honoree's name, as before.
  ['Birthday party for Vida on 5/2', 'Vida’s Birthday'],
  ['Retirement party for Bob on 5/1 for 40', 'Bob’s Retirement'],
  // Nobody's: her occasion phrase, as before.
  ['Thanksgiving dinner for 14 at my house on 11/26', 'Thanksgiving Dinner'],
  ["Game night at Vida's house on Friday", 'Game Night'],
  // The occasion's own name has a possessive in it (live walkthrough 12/16/2026: the event was saved as "New"): the name runs through it.
  ["New Year's Eve party for 75, December 31", "New Year's Eve Party"],
  ['New Year’s Eve dinner for 12 on 12/31', 'New Year’s Eve Dinner'],
];

describe('a named event keeps her words', () => {
  test.each(NAMED)('%s', (s, want) => {
    expect(nameOf(s)).toEqual({ name: want, placeholder: false });
  });
});

describe('an unnamed event falls back as before', () => {
  test.each(UNNAMED)('%s', (s, want) => {
    expect(nameOf(s).name).toBe(want);
  });
  test('nothing she said names it: the type, a placeholder', () => {
    expect(nameOf('50 people on 6/1, budget $500')).toEqual({ name: occasionShortName(parseSmartEventText('50 people on 6/1, budget $500').type) || 'Event', placeholder: true });
  });
});

// An iPhone types a curly apostrophe (smart punctuation). Live Safari run 12/16/2026: "New Year’s Eve party for 75" was read as a Birthday and named "Birthday";
// the same sentence with a straight apostrophe was a New Year's Eve Party. The type must not depend on which apostrophe she typed.
describe('a curly apostrophe is the same words as a straight one', () => {
  test.each([
    ["New Year's Eve party for 75, December 31"],
    ['New Year’s Eve party for 75, December 31'],
  ])('%s', (s) => {
    expect(parseSmartEventText(s).type).toBe("New Year's Eve Party");
    expect(nameOf(s)).toEqual({ name: s.split(' for ')[0].replace(/party$/, 'Party'), placeholder: false });
  });
});
