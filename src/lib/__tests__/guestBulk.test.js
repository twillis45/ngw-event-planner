// ─── SELECT MANY GUESTS, THEN MARK, NUDGE OR REMOVE (owner 12/17/2026, slice 3) ───
// The pure half of bulk: what is selected (always only what is shown), the ONE patch a bulk mark writes (rsvp and nothing
// else, so one Undo), the one patch a bulk remove writes, and the words. Made-up guests; nothing is sent.
import { selectedNames, namesLine, trimSelection, toggleId, selectAllState, selectAllIds, bulkMarkEdit, bulkRemoveEdit, bulkNudgeFor, nudgeLine, markWord } from '../guestBulk';
import { nudgeRecipients, nudgeCount } from '../replyNudge';

const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.toISOString(); };
const G = (id, name, over = {}) => ({ id, name, rsvp: '', invitedAt: day(9), invitedVia: 'email', email: id + '@example.com', ...over });
const EV = () => ({
  id: 'e1', guestMode: 'list', guestEstimate: 12, invitesSentAt: day(9), plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  guests: [
    G('a', 'Ana Ruiz', { rsvp: 'Yes', plusOne: 'Pat Ruiz' }), G('b', 'Ivy Reed', { nudgedAt: day(1), nudgedVia: 'email' }), G('c', 'Noah Lund'),
    G('d', 'Gus Webb', { email: '', phone: '' }), G('e', 'Zoe Tan', { rsvp: 'No' }), G('f', 'Leo Cruz', { email: '', phone: '555-0142' }),
  ],
});

describe('the selection is only what is shown', () => {
  it('trimSelection keeps shown ids in shown order and drops the rest', () => {
    expect(trimSelection(['c', 'zz', 'a'], ['a', 'b', 'c'])).toEqual(['a', 'c']);
    expect(trimSelection(null, ['a'])).toEqual([]);
  });
  it('toggleId adds then removes, and never keeps a duplicate', () => {
    expect(toggleId(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleId(['a', 'b'], 'a')).toEqual(['b']);
  });
  it('select all is scoped to what is shown: none, some, all', () => {
    expect(selectAllState([], ['a', 'b'])).toBe('none');
    expect(selectAllState(['a'], ['a', 'b'])).toBe('some');
    expect(selectAllState(['a', 'b', 'gone'], ['a', 'b'])).toBe('all');
    expect(selectAllState([], [])).toBe('none');
    expect(selectAllIds(['a'], ['a', 'b'])).toEqual(['a', 'b']);
    expect(selectAllIds(['a', 'b'], ['a', 'b'])).toEqual([]);   // all already: the row clears
  });
});

describe('a bulk mark is ONE patch that writes only guests[i].rsvp', () => {
  it('sets the reply on exactly the selected guests, leaves every other field and guest alone', () => {
    const ev = EV();
    const ed = bulkMarkEdit(ev, ['b', 'c'], 'Yes');
    expect(Object.keys(ed.patch)).toEqual(['guests']);                       // one key: one Undo restores it
    expect(ed.patch.guests).toHaveLength(ev.guests.length);
    ed.patch.guests.forEach((g, i) => {
      const was = ev.guests[i];
      if (['b', 'c'].includes(g.id)) { expect(g.rsvp).toBe('Yes'); const { rsvp: _a, ...rest } = g; const { rsvp: _b, ...restWas } = was; expect(rest).toEqual(restWas); }
      else expect(g).toEqual(was);
    });
    expect(Object.keys(ed.patch.guests[1]).sort()).toEqual(Object.keys(ev.guests[1]).sort());   // no new field, so no host-entered basis (a later row)
  });
  it('says what it did, how many are coming now (people, as the tile counts), and that nothing was sent', () => {
    const ev = EV();
    const ed = bulkMarkEdit(ev, ['b', 'c', 'f'], 'Yes');
    expect(ed.msg).toBe('You marked 3 as coming. 5 are coming now. Nothing was sent.');   // Ana + Pat (2) + 3
  });
  it('the four words: coming, maybe, can’t make it, no reply', () => {
    const ev = EV();
    expect(bulkMarkEdit(ev, ['c'], 'Maybe').msg).toMatch(/^You marked 1 as maybe\. 1 are maybe now\. Nothing was sent\.$/);
    expect(bulkMarkEdit(ev, ['c', 'b'], 'No').msg).toMatch(/^You marked 2 as can’t make it\. 3 can’t make it now\. Nothing was sent\.$/);
    expect(bulkMarkEdit(ev, ['a'], '').msg).toMatch(/^You marked 1 as no reply\. \d+ have no reply now\. Nothing was sent\.$/);
    expect(markWord('Yes')).toBe('coming');
  });
  it('nothing selected, or an unknown reply, writes nothing', () => {
    expect(bulkMarkEdit(EV(), [], 'Yes')).toBeNull();
    expect(bulkMarkEdit(EV(), ['a'], 'Perhaps')).toBeNull();
    expect(bulkMarkEdit(EV(), ['nobody'], 'Yes')).toBeNull();
  });
});

describe('a bulk remove is ONE patch, with no one told', () => {
  it('removes exactly the selected, in one patch', () => {
    const ed = bulkRemoveEdit(EV(), ['b', 'd', 'e']);
    expect(ed.patch.guests.map((g) => g.id)).toEqual(['a', 'c', 'f']);
    expect(ed.msg).toBe('Removed 3 guests. Nobody was told.');
    expect(bulkRemoveEdit(EV(), ['b']).msg).toBe('Removed 1 guest. Nobody was told.');
    expect(bulkRemoveEdit(EV(), [])).toBeNull();
  });
});

describe('nudge the selected (nudgeRecipients with a list of ids)', () => {
  it('a list of ids reaches only those ids and KEEPS the 3-day rule; a single id still bypasses it', () => {
    const ev = EV();
    const r = nudgeRecipients(ev, undefined, { only: ['b', 'c', 'f'] });
    expect(r.email.map((g) => g.id)).toEqual(['c']);        // Ivy was nudged yesterday: skipped
    expect(r.text.map((g) => g.id)).toEqual(['f']);
    expect(r.recentlyNudged).toBe(1);
    expect(nudgeCount(r)).toBe(2);
    expect(nudgeRecipients(ev, undefined, { only: 'b' }).email.map((g) => g.id)).toEqual(['b']);   // today's single-guest door, unchanged
    expect(nudgeCount(nudgeRecipients(ev, undefined, { only: [] }))).toBe(0);
  });
  it('bulkNudgeFor says who it reaches and who it does not, and never guesses a pronoun', () => {
    const ev = EV();
    const n = bulkNudgeFor(ev, ['b', 'c', 'd', 'e', 'f']);
    expect(n.reach).toBe(2);
    expect(n.reachIds.sort()).toEqual(['c', 'f']);
    expect(n.noReach).toEqual(['Gus Webb']);
    expect(n.recent).toEqual(['Ivy Reed']);
    expect(n.answered).toEqual(['Zoe Tan']);
    expect(nudgeLine(n)).toBe('Gus Webb has no phone or email, so they won’t get the nudge. Ivy Reed was nudged in the last 3 days. Selecting sends nothing.');
    expect(/\b(he|she|his|her|him)\b/i.test(nudgeLine(n))).toBe(false);
  });
  it('two with no way to reach them, and nothing to say but that selecting sends nothing', () => {
    const ev = EV(); ev.guests.push(G('g', 'Ada Yang', { email: '' }));
    expect(nudgeLine(bulkNudgeFor(ev, ['d', 'g']))).toBe('Gus Webb and Ada Yang have no phone or email, so they won’t get the nudge. Selecting sends nothing.');
    expect(nudgeLine(bulkNudgeFor(ev, ['c']))).toBe('Selecting sends nothing.');
  });
  it('a headcount plan, or nobody selected, reaches no one', () => {
    expect(bulkNudgeFor(EV(), []).reach).toBe(0);
    expect(bulkNudgeFor({ ...EV(), guestMode: 'count', invitesSentAt: undefined, guests: [] }, ['a']).reach).toBe(0);
  });
});

// ─── THE TABLET'S SELECTION PANEL SAYS WHO IS SELECTED (owner 12/18/2026) ───
describe('selectedNames / namesLine', () => {
  test('names come back in the list order, whatever order they were picked in', () => {
    expect(selectedNames(EV().guests, ['e', 'c'])).toEqual(['Noah Lund', 'Zoe Tan']);
  });
  test('an id that is not on the list is left out, and nothing selected is nobody', () => {
    expect(selectedNames(EV().guests, ['zz', 'c'])).toEqual(['Noah Lund']);
    expect(selectedNames(EV().guests, [])).toEqual([]);
    expect(selectedNames(null, ['c'])).toEqual([]);
  });
  test('the line says two names with "and", and shortens a long pick to two names and a count', () => {
    expect(namesLine(['Noah Lund', 'Zoe Tan'])).toBe('Noah Lund and Zoe Tan');
    expect(namesLine(['A A', 'B B', 'C C', 'D D', 'E E'])).toBe('A A, B B and 3 more');
  });
});
