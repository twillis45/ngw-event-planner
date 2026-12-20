// ─── THE HELPERS SCREEN READS ONE READER (owner 12/19/2026) ────────────────────────────────────────────────────────────────
// One status word per person, ONE precedence rule, and it lives in the reader (helperResponsibility), never in the screen.
// Precedence: handled (every job) > the helper's own link answer > the host's word > the open count. A decline is open work.
import { deriveHelperResponsibilities, helperPeople, helperStanding, helperStandings, helperJobLine, helperHasJobPage, helperStandingWords } from '../helperResponsibility';
import { helpersHeadline } from '../partPathsB';
import { helperMessageLine } from '../messageTimeline';

const ev = (over = {}) => ({
  id: 'hs1', name: 'Cookout', type: 'Cookout', date: '2027-08-01', guestMode: 'list', guestEstimate: 6, venueKind: 'home',
  guests: [{ id: 'g1', name: 'Jordan Ellis', rsvp: 'Yes', phone: '555-0100' }],
  timeline: [
    { id: 't1', task: 'Set up the tables', owner: 'Jordan Ellis' },
    { id: 't2', task: 'Run the grill', owner: 'Sam Okafor' },
    { id: 't3', task: 'Coffee urn', owner: 'Pat Alvarez' },
    { id: 't4', task: 'Stuffing', owner: 'Jordan Ellis' },
  ],
  vendors: [],
  ...over,
});
const peopleOf = (e) => helperPeople(deriveHelperResponsibilities(e).responsibilities);
const byName = (people, name) => people.find((p) => p.name === name);

describe('helperPeople carries who is on the guest list', () => {
  test('a guest helper has their guest id, a helper only has null', () => {
    const ps = peopleOf(ev());
    expect(byName(ps, 'Jordan Ellis').guestId).toBe('g1');
    expect(byName(ps, 'Sam Okafor').guestId).toBeNull();
  });
});

describe('helperStanding: one word per person, one precedence rule', () => {
  const sam = (e, answer) => helperStanding(byName(peopleOf(e), 'Sam Okafor'), answer);
  test('nothing known: Not confirmed, open', () => {
    expect(sam(ev())).toMatchObject({ id: 'not-confirmed', word: 'Not confirmed', ok: false });
  });
  test('the host\u2019s word: Confirmed', () => {
    expect(sam(ev({ helperConfirmed: { t2: true } }))).toMatchObject({ id: 'confirmed', word: 'Confirmed', ok: true });
  });
  test('her own yes through her link: Said yes', () => {
    expect(sam(ev(), { state: 'confirmed' })).toMatchObject({ id: 'said-yes', word: 'Said yes', ok: true });
  });
  test('her own no: Can\u2019t do it, and it is open work', () => {
    expect(sam(ev(), { state: 'declined' })).toMatchObject({ id: 'cant', word: 'Can\u2019t do it', ok: false });
  });
  test('her link answer outranks the host\u2019s word, both ways', () => {
    const marked = ev({ helperConfirmed: { t2: true } });
    expect(sam(marked, { state: 'declined' }).id).toBe('cant');
    expect(sam(ev(), { state: 'confirmed' }).id).toBe('said-yes');
  });
  test('handled outranks everything: a job that is done is Brought it, whatever she said', () => {
    const done = ev({ timeline: [{ id: 't2', task: 'Run the grill', owner: 'Sam Okafor', done: true }] });
    expect(sam(done, { state: 'declined' })).toMatchObject({ id: 'brought', word: 'Brought it', ok: true });
  });
  test('a person whose jobs differ says how many are confirmed, never a made-up word', () => {
    const e = ev({ helperConfirmed: { t4: true } });
    const j = helperStanding(byName(peopleOf(e), 'Jordan Ellis'));
    expect(j).toMatchObject({ id: 'partial', word: '1 of 2 confirmed', ok: false });
  });
  test('an answer with a state the server never writes is ignored, not guessed at', () => {
    expect(sam(ev(), { state: 'maybe' }).id).toBe('not-confirmed');
  });
  test('helperStandings keys by person id and reads the answers map the shell holds', () => {
    const ps = peopleOf(ev());
    const sam1 = ps.find((p) => p.name === 'Sam Okafor');
    const out = helperStandings(ps, { [sam1.id]: { state: 'declined' } });
    expect(out.find((p) => p.name === 'Sam Okafor').standing.id).toBe('cant');
    expect(out.find((p) => p.name === 'Pat Alvarez').standing.id).toBe('not-confirmed');
  });
});

describe('helpersHeadline', () => {
  const stand = (e, answers) => helperStandings(peopleOf(e), answers || {});
  test('counts a person who said they can\u2019t as open', () => {
    const ps = stand(ev(), {});
    const sam = ps.find((p) => p.name === 'Sam Okafor');
    expect(helpersHeadline(stand(ev(), { [sam.id]: { state: 'declined' } })).text).toBe('3 helpers to confirm');
  });
  test('one open person is singular', () => {
    const e = ev({ timeline: [{ id: 't2', task: 'Run the grill', owner: 'Sam Okafor' }] });
    expect(helpersHeadline(stand(e))).toEqual({ text: '1 helper to confirm', done: false });
  });
  test('everyone confirmed: All confirmed', () => {
    const e = ev({ helperConfirmed: { t1: true, t2: true, t3: true, t4: true } });
    expect(helpersHeadline(stand(e))).toEqual({ text: 'All confirmed', done: true });
  });
  test('nobody helping: no headline at all (the screen says it plainly)', () => {
    expect(helpersHeadline(stand(ev({ timeline: [] })))).toEqual({ text: null, done: false });
  });
});

describe('helperMessageLine: one quiet line, never "Asked", never "Sent" without a record', () => {
  const line = (e, id, helperAnswers = []) => helperMessageLine({ event: e, helperId: id, helpers: peopleOf(e).map((p) => ({ id: p.id, name: p.name })), helperAnswers });
  test('no link and no record: says so plainly, claims nothing', () => {
    const l = line(ev(), 'g1');
    expect(l.text).toMatch(/nothing recorded/i);
    expect(l.text).not.toMatch(/\b(asked|sent|emailed|delivered)\b/i);
  });
  test('a link was made: "Link made", and says no send is recorded', () => {
    const l = line(ev({ helperLinkIds: ['g1'] }), 'g1');
    expect(l.text).toMatch(/link made/i);
    expect(l.text).toMatch(/no send recorded/i);
    expect(l.text).not.toMatch(/\b(asked|emailed|delivered)\b/i);
  });
  test('the host recorded a handoff: it says the host\u2019s word, not that it arrived', () => {
    const e = ev({ helperLinkIds: ['g1'], sendLedger: { 'Jordan: your jobs': { status: 'handed_off', channel: 'sms', at: '2027-07-01T12:00:00.000Z', about: { kind: 'helper', id: 'g1' } } } });
    const l = line(e, 'g1');
    expect(l.text).not.toMatch(/\bdelivered\b/i);
    expect(l.text).toMatch(/handed off/i);
  });
});

describe('a job in words, and whether a person has a page to send', () => {
  test('a dish says it is brought to the party, with no time; a day-schedule cue shows its stored hour', () => {
    expect(helperJobLine({ source: 'foodOwner', itemType: 'food' })).toBe('Food plan \u00b7 Brought to the party');
    expect(helperJobLine({ source: 'ros.owner', itemType: 'setup', when: '3:00 PM' })).toBe('The day\u2019s schedule \u00b7 3:00 PM');
    expect(helperJobLine({ source: 'ros.owner', itemType: 'setup', when: null })).toBe('The day\u2019s schedule');
  });
  test('a run-of-show job carries its own hour from the reader; a checklist step carries none', () => {
    const e = ev({ ros: [{ id: 'r1', segment: 'Set up the tables', owner: 'Jordan Ellis', time: '3:00 PM' }] });
    const jobs = deriveHelperResponsibilities(e).responsibilities;
    expect(jobs.find((j) => j.itemId === 'r1').when).toBe('3:00 PM');
    expect(jobs.find((j) => j.itemId === 't2').when).toBeUndefined();
  });
  test('a person whose only job is a supply has no job page; any other job gives one', () => {
    expect(helperHasJobPage({ items: [{ itemType: 'supply' }] })).toBe(false);
    expect(helperHasJobPage({ items: [{ itemType: 'supply' }, { itemType: 'task' }] })).toBe(true);
    expect(helperHasJobPage(null)).toBe(false);
  });
});

describe('helperStandingWords: the word is said once when everyone stands the same', () => {
  test('three people all Not confirmed: said once at the list, not on the rows', () => {
    const ps = helperStandings(peopleOf(ev()), {});
    const w = helperStandingWords(ps);
    expect(w.list).toBe('Not confirmed');      // Jordan (2 jobs, none confirmed) is Not confirmed too, so all three stand the same
    const same = helperStandings(peopleOf(ev({ timeline: [{ id: 'a', task: 'A', owner: 'Sam Okafor' }, { id: 'b', task: 'B', owner: 'Pat Alvarez' }] })), {});
    const w2 = helperStandingWords(same);
    expect(w2.list).toBe('Not confirmed');
    expect(same.map((p) => w2.row(p))).toEqual([null, null]);
  });
  test('people who differ each say their own word; a partial person always does', () => {
    const e = ev({ helperConfirmed: { t4: true } });
    const ps = helperStandings(peopleOf(e), {});
    const w = helperStandingWords(ps);
    expect(w.list).toBeNull();
    expect(ps.map((p) => w.row(p))).toContain('1 of 2 confirmed');
  });
});
