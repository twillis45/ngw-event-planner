// ─── GRIEF IS NEVER A PARTY (owner, 12/30/2026: "Fix funerals first") ────────
// "Funeral for my dad" saved with no type and no steps, and the invite said
// "You're invited! We're hosting Dad's celebration." Every sentence that names
// a mourning gathering is run through creation and then every outward text.
// One list decides (lib/griefWords.mjs); lib/solemn isSolemnEvent is the one flag.
import fs from 'fs';
import path from 'path';
import { HOST_TYPES, parseSmartEventText } from '../smartParseEvent';
import { eventFromSentence } from '../eventFromSentence';
import { isSolemnEvent } from '../solemn';
import * as D from '../doItForMe';
import { inviteMessage, suggestedInviteLine } from '../inviteDeck';
import { inviteTone } from '../inviteTone';
import { shareWords } from '../shareWords';
import { searchOccasions, noMatchLine } from '../occasionSearch';
import { replyByProblem } from '../guestEdits';
import { proposeReplyBy } from '../replyBy';
import { guestTravelMessage } from '../weather';
import { checklistPhases } from '../checklistPhases';
import { heartPlaceholders } from '../heartPrompts';
import { playbookChecklist } from '../playbooks';
import { WORDS_SOURCE, PLACES_SOURCE } from '../griefWords.mjs';

const CASES = require('./fixtures/griefWords.fixture.json');
import { useFrozenClock } from '../../testUtils/frozenClock';

// The fixtures' dates are ahead of this day: a passed date gets different words (batch 3, J7).
useFrozenClock('2026-06-01T12:00:00.000Z');
const NOW = new Date('2026-12-30T12:00:00');
const HOST = { name: 'Sam' };
const URL = 'https://example.com/r';
const said = (text, more = {}) => ({
  ...eventFromSentence({ text, parsed: parseSmartEventText(text, { now: NOW }), said: {}, id: 'e', rsvpCode: 'r', now: NOW }), date: '2027-01-20', ...more,
});
// Nor "You're invited" in any form (owner, 12/30/2026: "Remove you're invited").
const PARTY = /(?:you(?:[’']re| are)|cordially) invited|celebrating|\bparty\b|raise your glass|\btoast\b|See you (?:soon|there)|Can’t wait|kick off|Looking forward|You’ve got this|same without you|come too|Save the date|birthday|friendly nudge|Thanks!|hosting/i;
// The host's own words for the day ("Homegoing Celebration") are not ours.
const ours = (ev, text) => String(text || '').split(ev.name).join('').split(URL).join('');

function everyOutwardText(ev) {
  const opts = { rsvpUrl: URL };
  const drafts = {
    ...Object.fromEntries(D.INVITE_VOICES.filter((v) => D.inviteVoicesFor(ev).includes(v)).map((voice) => [`invite ${voice}`, D.draftInvite(ev, HOST, { ...opts, voice })])),
    'invite, no link': D.draftInvite(ev, HOST),
    brief: D.draftGuestBrief(ev, HOST, opts), nudge: D.draftRsvpChase(ev, HOST, opts), 'day before': D.draftDayBeforeDetails(ev, HOST, opts),
    thanks: D.draftThankYou(ev, HOST), recap: D.draftRecap(ev, HOST), words: D.draftToast(ev, HOST),
    ...Object.fromEntries([['vendor inquiry', { category: 'Catering' }], ['booked vendor', { category: 'Catering', status: 'Booked' }]].map(([k, v]) => [k, D.draftVendorOutreach(ev, v, HOST)])),
    'venue inquiry': D.draftVenueInquiry({ ...ev, venueKind: '', venue: '' }, HOST),
    helpers: D.draftHelperBrief({ ...ev, ros: [{ time: '16:00', segment: 'Set the tables' }] }, HOST), vendor: D.draftVendorReconfirm({ ...ev, startTime: '16:00', startTimeSource: 'host' }, { name: 'Ana' }, HOST),
    ...Object.fromEntries(['general', 'parking', 'rain', 'location', 'time', 'arrival'].map((type) => [`update ${type}`, D.draftGuestUpdate(ev, { type }, HOST)])),
  };
  const share = shareWords(ev, URL); const past = shareWords(ev, URL, { past: true }); const own = shareWords(ev, URL, { own: true });
  return {
    ...Object.fromEntries(Object.entries(drafts).map(([k, d]) => [k, `${d.subject}\n${d.body}`])),
    'invite, her own line': (() => { const d = D.draftInvite({ ...ev, deckLine: 'Come and sit with us.' }, HOST, opts); return `${d.subject}\n${d.body}`; })(),
    share: `${share.title}\n${share.text}`, 'share, after': `${past.title}\n${past.text}`, 'share, own': `${own.title}\n${own.text}`,
    'line on the invite': inviteMessage(ev).text, 'suggested line': suggestedInviteLine(ev),
    weather: guestTravelMessage(ev, { kind: 'snow' }),
    'steps after': checklistPhases(ev, [{ t: { leadDays: 2 }, i: 0 }], NOW).map((x) => x.label).join(' '),
  };
}

describe.each(CASES.grief)('%s', (text) => {
  const ev = said(text);
  test('is read as mourning by the one flag, from its saved type and name', () => {
    expect(isSolemnEvent({ type: ev.type, name: ev.name })).toBe(true);
    expect(isSolemnEvent({ type: text })).toBe(true);
  });
  test('no outward text sounds like a party', () => {
    const loud = Object.entries(everyOutwardText(ev)).filter(([, t]) => PARTY.test(ours(ev, t))).map(([k, t]) => `${k}: ${t}`);
    expect(loud).toEqual([]);
  });
  test('the page is quiet, and Playful is not offered', () => {
    expect(inviteTone({ ...ev, inviteStyle: '' })).toBe('muted');
    expect(D.inviteVoicesFor(ev)).not.toContain('playful');
    expect(D.eventCulturalMeta(ev).sombre).toBe(true);
    expect(heartPlaceholders(`${ev.type || ''} ${ev.name}`).honoree).toBe('Their name');
  });
});

describe.each(CASES.notGrief.filter(Boolean))('%s', (text) => {
  test('is not a mourning day', () => {
    const ev = said(text);
    expect(isSolemnEvent(ev)).toBe(false);
    expect(isSolemnEvent({ name: text })).toBe(false);
    expect(ev.type).not.toBe('Repast');
  });
});

// She says someone died and that people are coming; no word names the day.
describe.each(CASES.loss)('%s', (text) => {
  const ev = said(text);
  test('is a memorial, by its saved name, and no outward text sounds like a party', () => {
    expect(ev.name).toMatch(/Memorial$/);
    expect(isSolemnEvent({ name: ev.name })).toBe(true);
    const all = everyOutwardText(ev);
    expect(Object.entries(all).filter(([, t]) => PARTY.test(ours(ev, t))).map(([k, t]) => `${k}: ${t}`)).toEqual([]);
    expect(D.draftInvite(ev, HOST).body).toMatch(/^We’re gathering to remember/);
  });
});
test.each(CASES.notLoss)('%s: is not a mourning day', (text) => {
  const ev = said(text);
  expect([isSolemnEvent(ev), ev.type === 'Repast']).toEqual([false, false]);
});
test.each([
  ['My dad passed away, dinner for Mom Saturday', 'Dad'], ['Uncle Ray passed on Tuesday, family coming to my house', 'Uncle Ray'], ['Rosa passed away, lunch at my place for 30', 'Rosa'],
  ['We lost Rosa. Get-together June 12 for 25', 'Rosa'], ['We lost my grandmother, dinner at the church hall June 12', 'Grandmother'], ['My uncle Ray died, dinner for my cousin Joe', 'Uncle Ray'],
  ['My brother Marcus died, gathering June 12', 'Marcus'], ['Gathering for family after the passing of my aunt', ''], ['My husband has died, 50 people coming back to the house', ''], ['Vida is hosting a gathering, her father passed away', ''],
])('%s remembers "%s", never the living', (text, who) => {
  const ev = said(text);
  expect(ev.honoree).toBe(who); expect(ev.name).toBe(who ? `${who}’s Memorial` : 'Memorial');
});

describe('a title and a name are one name', () => {
  test.each([
    ['Repast for Grandma Rose', 'Grandma Rose', 'Grandma Rose’s Repast'], ['Celebration of life for Uncle Ray', 'Uncle Ray', 'Uncle Ray’s Celebration of Life'], ['Homegoing for Mother Ellis', 'Mother Ellis', 'Mother Ellis’s Homegoing'],
    ['Funeral for my uncle Ray', 'Uncle Ray', 'Uncle Ray’s Funeral'], ['Birthday for Grandma Rose', 'Grandma Rose', null], ['birthday for my grandma rose', 'Grandma Rose', null], ['Birthday for Uncle Ray Smith at my house', 'Uncle Ray Smith', null],
    ['Birthday for Aunt Rosa in Miami, FL', 'Aunt Rosa', null], ['Birthday for Aunt May June 5', 'Aunt May', null], ['Party for Coach Ray', 'Coach Ray', null], ['Retirement dinner for Mrs. Ellis', 'Mrs. Ellis', null], ['Birthday for Nana Rose', 'Nana Rose', null], ['Uncle Ray turns 50 June 12', 'Uncle Ray', null],
    // A day, a month or the party is not her name.
    ['Birthday for Grandma June 5', 'Grandma', null], ['Birthday for Grandma Saturday', 'Grandma', null], ['Birthday for Mom Friday', 'Mom', null], ['For Grandma Birthday Dinner', 'Grandma', null], ['Birthday for my brother Marcus', 'Marcus', null], ['Birthday for Vida', 'Vida', null],
  ])('%s: %s', (text, honoree, name) => {
    const ev = said(text); expect(ev.honoree).toBe(honoree); if (name) expect(ev.name).toBe(name);
  });
});

test('the note to a vendor or a venue says what it is, gently', () => {
  for (const text of ['One year memorial dinner for my son', 'Funeral for my dad', 'Repast for Grandma Rose', 'Shiva for my father', 'My dad passed away, gathering for 40']) {
    const ev = { ...said(text), venueKind: '', venue: '', guestCount: 40 };
    const notes = [D.draftVendorOutreach(ev, { category: 'Catering' }, HOST), D.draftVenueInquiry(ev, HOST)];
    for (const n of notes) {
      expect(n.body).toContain('I’m arranging a memorial gathering on Wednesday, January 20');
      expect(n.subject).toMatch(/^Memorial gathering · /);
      expect(n.body).not.toMatch(/planning|\brepast\b|party|so much!/i);
    }
    expect(D.draftVendorOutreach(ev, { category: 'Catering', status: 'Booked' }, HOST).body).toContain('Confirming the details for the memorial gathering');
  }
  expect(D.draftVendorOutreach({ type: 'Birthday', date: '2027-01-20' }, { category: 'Catering' }, HOST).body).toContain('I’m planning a birthday');
});

test('a reply-by date is not said to be before "the party"', () => {
  expect(replyByProblem({ type: 'Repast', date: '2027-01-10' }, '2027-01-10', '2026-12-30')).not.toMatch(/party/);
  expect(replyByProblem({ type: 'Birthday', date: '2027-01-10' }, '2027-01-10', '2026-12-30')).toMatch(/party/);
});

describe('what creation saves', () => {
  test.each([
    ['Funeral for my dad', 'Repast', 'Dad’s Funeral'], ['Homegoing for Mother Ellis', 'Repast', null], ['Wake for my brother', 'Repast', 'Brother’s Wake'],
    ['Memorial for Dad', 'Repast', 'Dad’s Memorial'], ['Burial for my uncle', 'Repast', 'Uncle’s Burial'], ['Dinner after the funeral for Dad', 'Repast', null],
  ])('%s is the Repast plan, with steps, under her own word', (text, type, name) => {
    const ev = said(text);
    expect(ev.type).toBe(type);
    expect(playbookChecklist(ev, NOW).length).toBeGreaterThan(0);
    if (name) expect(ev.name).toBe(name);
  });
  // The Repast plan names a church hall, a ham and the burial, so it is not
  // assumed for another faith's mourning or for a day long after.
  test.each(['Headstone unveiling for Dad', 'Death anniversary dinner for Mom'])('%s is not given the Repast plan', (text) => {
    expect([null, 'Dinner Party']).toContain(said(text).type);
  });
  // Shiva and the year-on dinner have their own plans (owner scheduled audit 2.1, 1/1/2027).
  test.each([['Shiva for my father', 'Shiva'], ['Yahrzeit for my mother', 'Memorial dinner'], ['One year memorial dinner for my son', 'Memorial dinner']])('%s has its own plan', (text, type) => {
    expect(said(text).type).toBe(type);
  });
  test('another occasion named first keeps its own plan', () => {
    expect(said('Wedding with a memorial table for Dad').type).toBe('Wedding');
    expect(said('Family reunion with a memorial for those we lost').type).toBe('Reunion');
  });
});

describe('the occasion search box', () => {
  const box = (q) => searchOccasions(q, HOST_TYPES);
  test.each(['funeral', 'Funeral', 'memorial', 'wake', 'homegoing', 'celebration of life', 'burial', 'repast', 'visitation', 'viewing', 'passed away', 'fune', 'memor', 'celebration of l'])('"%s" is answered, with the Repast first', (q) => {
    expect(box(q)[0]).toBe('Repast');
  });
  // Creation gives these no plan, so the box offers none, and no bbq either.
  test.each(['nine night'])('"%s" is offered no plan that is not theirs', (q) => {
    expect(box(q)).toEqual([]); expect(noMatchLine(q)).toBe('Nothing matches.');
  });
  test.each([['bbq', 'The Cookout'], ['boil', 'Crawfish Boil'], ['birthday', 'Birthday'], ['wedding', 'Wedding']])('"%s" still finds %s', (q, type) => {
    expect(box(q)).toContain(type); expect(box(q)).not.toContain('Repast');
  });
});

describe('the reply-by date', () => {
  const at = (type, date, more) => proposeReplyBy({ type, name: type, date, ...more }, NOW);
  test('a repast 11 days out is not given tomorrow, with or without a caterer', () => {
    expect(at('Repast', '2027-01-10')).toMatchObject({ iso: null, tooClose: true });
    expect(at('Repast', '2027-01-10', { vendors: [{ name: 'Ana', category: 'Catering' }] })).toMatchObject({ iso: null, tooClose: true });
    expect(at(null, '2027-01-10', { name: 'Father’s Shiva' }).iso).toBe(null);
  });
  test('a party 11 days out, and a memorial months out, still get one', () => {
    // A week from today, not tomorrow (batch 3, 3.4).
    expect(at('Birthday', '2027-01-10').iso).toBe('2027-01-06');
    expect(at('Repast', '2027-04-10').iso).toBe('2027-03-31');
  });
});

describe('one list, one flag', () => {
  const root = path.join(__dirname, '../../..');
  // The guest and host pages are read the same way in their own suite (theShellAsksTheOneMourningFlag).
  test('no other file keeps its own list of grief words', () => {
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) return /__tests__|__fixtures__|node_modules|playbooks|review-artifacts/.test(f.name) ? [] : walk(p);
      return /\.(js|jsx|mjs)$/.test(f.name) && !/\.test\./.test(f.name) ? [p] : [];
    });
    const copies = walk(path.join(root, 'src'))
      .filter((p) => !/src\/(App\.js|lib\/griefWords\.mjs)$/.test(p))
      .filter((p) => fs.readFileSync(p, 'utf8').split('\n').some((l) => !/^\s*(\/\/|\*)/.test(l) && /\/[^/]*(?:memorial|funeral|repast)[^/]*\|[^/]*\/|\/[^/]*\|[^/]*(?:memorial|funeral|repast)[^/]*\//i.test(l)))
      .map((p) => path.relative(root, p)).sort();
    // Not mourning tests: a crowd-size table, a park reader, who brings the food, and the holiday names.
    expect(copies).toEqual(['attendanceModel', 'cityText', 'communitySource', 'smartParseEvent'].map((f) => `src/lib/${f}.js`));
  });
  test('the server’s copy is this list, word for word', () => {
    const py = fs.readFileSync(path.join(root, 'backend/app/email_frame.py'), 'utf8');
    expect(py).toContain(`GRIEF_WORDS = r"""${WORDS_SOURCE}"""`);
    expect(py).toContain(`GRIEF_PLACES = r"""${PLACES_SOURCE}"""`);
  });
});
