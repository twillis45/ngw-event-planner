// "Which Maria replied?" (owner: "Build it", 12/26/2026). A reply whose name
// fits two or more guests is never written on the first of them: it is held as
// its own row, with no group, and the host picks. The reply's own invite link,
// or an email or phone matching exactly one of them, settles it with no ask.
// The answer is kept by the reply's key, never by the name; allergies are
// added to what the host has, never put in its place.
import { mergeGuestReplies, confirmSameGuest, keepSeparateGuest, sameGuestAskLine, noticeOnGuests, askedGuests } from '../guestMerge';
import { whichRepliedAsk, sameGuestEdit } from '../guestEdits';
import { nudgeRecipients } from '../replyNudge';

const marias = () => [
  { id: 'g1', name: 'Maria Garcia', group: 'Family', rsvp: '', allergens: ['Shellfish'], email: 'mg@example.com' },
  { id: 'g2', name: 'Maria Lopez', group: 'Work', rsvp: '', phone: '555-010-0102' },
];
const reply = (extra) => ({ name: 'Maria', rsvp: 'Yes', allergens: ['Peanut'], idempotencyKey: 'k1', at: '2027-01-02T10:00:00Z', ...extra });
const merge = (list, ...subs) => mergeGuestReplies(list, subs);
const held = (gs) => gs.filter((g) => Array.isArray(g.maybeSameAs));
const ev = (guests) => ({ guestMode: 'list', guests });

describe('a name two guests share is asked about, never guessed', () => {
  test('the reply is its own row with no group; neither guest is touched', () => {
    const list = marias();
    const { guests, added } = merge(list, reply());
    expect(added).toBe(1);
    expect(guests.slice(0, 2)).toEqual(list);
    expect(guests[2]).toMatchObject({ name: 'Maria', group: '', rsvp: 'Yes', allergens: ['Peanut'], maybeSameAs: ['g1', 'g2'] });
  });

  test.each([
    ['Jr. and Sr.', ['James Carter Sr.', 'James Carter Jr.'], 'James Carter'],
    ['the same full name twice', ['Maria Garcia', 'Maria Garcia'], 'Maria Garcia'],
    ['a short first name', ['Sam Lee', 'Sam Park'], 'Sam'],
    ['a bare row beside a full one', ['Maria', 'Maria Garcia'], 'Maria'],
  ])('%s', (_w, names, typed) => {
    const list = names.map((name, i) => ({ id: 'r' + i, name, rsvp: '' }));
    const { guests } = merge(list, { name: typed, rsvp: 'Yes', idempotencyKey: 'k' });
    expect(guests[2]).toMatchObject({ name: typed, group: '', maybeSameAs: ['r0', 'r1'] });
  });

  test.each([
    ['an accent on one of them', ['María Garcia', 'Maria Lopez'], 'Maria'],
    ['an accent on both', ['María Garcia', 'María Lopez'], 'Maria'],
    ['both last names typed', ['Maria Garcia', 'Maria Lopez'], 'Maria Garcia Lopez'],
  ])('%s', (_w, names, typed) => {
    const list = names.map((name, i) => ({ id: 'r' + i, name, rsvp: '' }));
    const { guests } = merge(list, { name: typed, rsvp: 'Yes', idempotencyKey: 'k' });
    expect(guests.slice(0, 2)).toEqual(list);
    expect(guests[2]).toMatchObject({ maybeSameAs: ['r0', 'r1'] });
  });

  test('her last name picks her row over a bare "Maria"', () => {
    const list = ['Maria', 'Maria Lopez'].map((name, i) => ({ id: 'r' + i, name, rsvp: '' }));
    const { guests } = merge(list, reply({ name: 'Maria Ann Lopez' }));
    expect(guests.map((g) => g.rsvp)).toEqual(['', 'Yes']);
  });

  test('a full name that says which is not asked about', () => {
    const { guests, added } = merge(marias(), reply({ name: 'Maria Lopez' }));
    expect(added).toBe(0);
    expect(guests[1].rsvp).toBe('Yes');
    expect(guests[0].rsvp).toBe('');
  });

  test('a held reply stays held on every later visit, and takes a changed answer', () => {
    const first = merge(marias(), reply()).guests;
    const again = merge(first, reply());
    expect(again.added + again.merged).toBe(0);
    expect(again.guests).toEqual(first);
    const changed = merge(first, reply({ rsvp: 'No', at: '2027-01-03T10:00:00Z' })).guests;
    expect(changed).toHaveLength(3);
    expect(changed[0]).toEqual(first[0]);
    expect(changed[2].rsvp).toBe('No');
  });

  test('a second "Maria" is held on its own and leaves the first one’s allergy', () => {
    const { guests } = merge(marias(), reply(), reply({ idempotencyKey: 'k2', rsvp: 'No', allergens: [], at: '2027-01-02T11:00:00Z' }));
    expect(held(guests)).toHaveLength(2);
    expect(held(guests)[0]).toMatchObject({ rsvp: 'Yes', allergens: ['Peanut'] });
  });

  test('a deleted held reply leaves the list', () => {
    const first = merge(marias(), reply()).guests;
    expect(merge(first, reply({ withdrawn: true })).guests).toHaveLength(2);
  });
});

describe('never asked when it can be known', () => {
  test('her own invite link', () => {
    const { guests, added } = merge(marias(), reply({ guestId: 'g2' }));
    expect(added).toBe(0);
    expect(guests[1].rsvp).toBe('Yes');
  });

  test.each([
    ['email', { email: 'mg@example.com' }, 0],
    ['phone', { phone: '(555) 010-0102' }, 1],
  ])('an %s matching exactly one', (_w, contact, ix) => {
    const { guests, added } = merge(marias(), reply(contact));
    expect(added).toBe(0);
    expect(guests[ix].rsvp).toBe('Yes');
    expect(guests[ix].repliedAs).toBeUndefined(); // "Maria" is not a new name for her
  });

  test('a contact both share, or one each, settles nothing', () => {
    const shared = marias().map((g) => ({ ...g, email: 'home@example.com' }));
    expect(merge(shared, reply({ email: 'home@example.com' })).added).toBe(1);
    expect(merge(marias(), reply({ email: 'mg@example.com', phone: '555-010-0102' })).added).toBe(1);
  });
});

describe('a held reply whose guest becomes known', () => {
  test.each([
    ['her own link', { guestId: 'g2' }],
    ['a phone', { phone: '555-010-0102' }],
    ['her full name', { name: 'Maria Lopez' }],
  ])('%s: it moves to her, counted once, nothing asked, no allergy lost', (_w, extra) => {
    const first = merge(marias(), reply()).guests;
    const { guests, added, merged } = merge(first, reply({ ...extra, allergens: ['Egg'], at: '2027-01-03T10:00:00Z' }));
    expect([added, merged]).toEqual([0, 1]);
    expect(guests).toHaveLength(2);
    expect(guests[0]).toEqual(first[0]);
    expect(guests[1]).toMatchObject({ rsvp: 'Yes', allergens: ['Peanut', 'Egg'] });
  });
});

describe('the answer', () => {
  const asked = () => merge(marias(), reply()).guests;
  const rowId = 'g-rsvp-k1';

  test('picked: the reply moves to that guest, allergies added, no nickname saved', () => {
    const out = confirmSameGuest(asked(), rowId, 'g1');
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ name: 'Maria Garcia', group: 'Family', rsvp: 'Yes', allergens: ['Shellfish', 'Peanut'] });
    expect(out[0].aka).toBeUndefined();
    expect(out[1].rsvp).toBe('');
  });

  test('remembered by the reply’s own key: it follows her, the next "Maria" is still asked', () => {
    const out = confirmSameGuest(asked(), rowId, 'g2');
    const again = merge(out, reply({ rsvp: 'Maybe', at: '2027-01-03T10:00:00Z' }));
    expect(again.added).toBe(0);
    expect(again.guests[1].rsvp).toBe('Maybe');
    expect(again.guests[1].repliedAs).toBeUndefined();
    const next = merge(out, reply({ idempotencyKey: 'k9', at: '2027-01-03T10:00:00Z' }));
    expect(held(next.guests)).toHaveLength(1);
  });

  test('someone else: a guest of their own, not asked again', () => {
    const out = keepSeparateGuest(asked(), rowId);
    expect(out[2].maybeSameAs).toBeUndefined();
    const again = merge(out, reply());
    expect(again.added + again.merged).toBe(0);
    expect(again.guests).toEqual(out);
  });

  test('a picked reply keeps the host’s own contact', () => {
    const list = asked().map((g) => (g.id === rowId ? { ...g, email: 'new@example.com' } : g));
    const out = confirmSameGuest(list, rowId, 'g1');
    expect(out[0].email).toBe('mg@example.com');
    expect(out[0].repliedAs).toEqual({ email: 'new@example.com' });
  });

  test('an answer the guest gave after the held reply stays; the allergy is still added', () => {
    const newer = reply({ name: 'Maria Garcia', idempotencyKey: 'k2', allergens: [], at: '2027-01-05T10:00:00Z' });
    const old = reply({ rsvp: 'No' });
    const { guests } = merge(marias(), old, newer);
    const { patch, msg } = sameGuestEdit(ev(guests), rowId, 'g1');
    expect(patch.guests[0]).toMatchObject({ rsvp: 'Yes', allergens: ['Shellfish', 'Peanut'] });
    expect(msg).toBe('Maria Garcia is coming, with a peanut allergy.');
    expect(merge(patch.guests, old, newer).merged).toBe(0); // the next visit changes nothing
  });

  test('the free-text needs are added to as well, once', () => {
    const list = marias().map((g) => (g.id === 'g1' ? { ...g, needs: 'Shellfish' } : g));
    const sub = reply({ name: 'Maria Garcia', needs: 'Peanut' });
    const first = merge(list, sub).guests;
    expect(first[0].needs).toBe('Shellfish, Peanut');
    expect(merge(first, sub).guests).toEqual(first);
  });

  test('a reply that goes straight to a guest adds to their allergies', () => {
    const { guests } = merge(marias(), reply({ name: 'Maria Garcia' }));
    expect(guests[0].allergens).toEqual(['Shellfish', 'Peanut']);
  });

  test('one of the two removed while it waits: the one-name question', () => {
    const list = asked().filter((g) => g.id !== 'g2');
    expect(askedGuests(list, list[1]).map((g) => g.id)).toEqual(['g1']);
    expect(whichRepliedAsk(ev(list))).toBeNull();
    expect(merge(list, reply()).guests).toEqual(list); // the reply re-arriving does not answer it for her
    expect(sameGuestEdit(ev(list), rowId, true).patch.guests[0].aka).toBeUndefined();
  });
});

describe('a plan from before this change', () => {
  test('a reply already merged is not asked about again, and nothing is rewritten', () => {
    const at = '2027-01-02T10:00:00Z';
    const list = marias();
    Object.assign(list[0], { rsvp: 'Yes', allergens: ['Shellfish', 'Peanut'], repliedAt: at });
    const same = merge(list, reply({ at }));
    expect(same.added + same.merged).toBe(0);
    expect(same.guests).toHaveLength(2);
    expect(same.guests[1]).toBe(list[1]);
  });

  test('two replies already on one guest: neither is asked about, and her answer stays', () => {
    const list = marias();
    Object.assign(list[0], { rsvp: 'No', repliedAt: '2027-01-03T10:00:00Z' });
    const same = merge(list, reply({ allergens: [] }), reply({ idempotencyKey: 'k2', rsvp: 'No', allergens: [], at: '2027-01-03T10:00:00Z' }));
    expect(same.added + same.merged).toBe(0);
    expect(same.guests[0].rsvp).toBe('No');
  });
});

describe('the words', () => {
  const ask = (extra, list = marias()) => whichRepliedAsk(ev(merge(list, reply(extra)).guests));

  test('the question, as approved', () => {
    expect(ask()).toMatchObject({
      heading: 'Which Maria replied?',
      said: '“Maria” is coming, with a peanut allergy.',
      saved: 'Saved. The allergy is in your food plan. Neither Maria is marked yet.',
      choices: [
        { id: 'g1', label: 'Maria Garcia', sub: 'Family · No reply yet' },
        { id: 'g2', label: 'Maria Lopez', sub: 'Work · No reply yet' },
        { id: false, label: 'Someone else', sub: 'A new guest' },
      ],
      n: 1, of: 1, note: '',
    });
  });

  test.each([
    [{ allergens: [] }, '“Maria” is coming.', 'Saved and counted. Neither Maria is marked yet.'],
    [{ rsvp: 'No' }, '“Maria” can’t make it.', 'Saved. Neither Maria is marked yet.'],
    [{ rsvp: 'Maybe', allergens: [] }, '“Maria” might come.', 'Saved. Neither Maria is marked yet.'],
    [{ allergens: ['Egg', 'Tree nuts'] }, '“Maria” is coming, with egg and tree nut allergies.', 'Saved. The allergies are in your food plan. Neither Maria is marked yet.'],
  ])('%j', (extra, said, saved) => { expect(ask(extra)).toMatchObject({ said, saved }); });

  test('the note is quoted; one who already answered says so; two waiting count', () => {
    const list = marias().map((g) => (g.id === 'g2' ? { ...g, rsvp: 'Yes' } : g));
    const q = whichRepliedAsk(ev(merge(list, reply({ note: 'From book club' }), reply({ idempotencyKey: 'k2', at: '2027-01-01T10:00:00Z' })).guests));
    expect(q).toMatchObject({ rowId: 'g-rsvp-k2', n: 1, of: 2 }); // oldest first
    expect(ask({ note: 'From book club' }, list).note).toBe('From book club');
    expect(ask({}, list).choices[1].sub).toBe('Work · Already said yes');
  });

  test('the same full name twice is told apart by email or phone', () => {
    const list = marias().map((g) => ({ ...g, name: 'Maria Garcia' }));
    expect(ask({ name: 'Maria Garcia' }, list).choices.map((c) => c.sub)).toEqual(['mg@example.com · No reply yet', '555-010-0102 · No reply yet', 'A new guest']);
  });

  test('the saved line after the tap', () => {
    const guests = merge(marias(), reply()).guests;
    expect(sameGuestEdit(ev(guests), 'g-rsvp-k1', 'g1').msg).toBe('Maria Garcia is coming, with a peanut allergy.');
    expect(sameGuestEdit(ev(guests), 'g-rsvp-k1', false).msg).toBe('Maria is on your list as a new guest.');
  });

  test('the replies-came-in line names both', () => {
    const list = marias();
    expect(sameGuestAskLine(list, merge(list, reply()).guests)).toBe(' A reply signed “Maria” could be Maria Garcia or Maria Lopez — check Guests.');
  });
});

describe('the replies-came-in line once the host is on Guests (owner 12/26/2026)', () => {
  const check = { label: 'Check' };
  test('it drops "check Guests" and its button, for one question and for several', () => {
    const list = marias();
    const one = sameGuestAskLine(list, merge(list, reply()).guests);
    const two = sameGuestAskLine(list, merge(list, reply(), reply({ idempotencyKey: 'k2' })).guests);
    expect(noticeOnGuests('1 reply came in.' + one, check)).toEqual({ msg: '1 reply came in. A reply signed “Maria” could be Maria Garcia or Maria Lopez.', action: null });
    // The shell adds what the new count moved after it (HostShellV2 patchEvent).
    expect(noticeOnGuests(one + ' What moved: Expected cost.', check)).toEqual({ msg: ' A reply signed “Maria” could be Maria Garcia or Maria Lopez. What moved: Expected cost.', action: null });
    expect(noticeOnGuests(two, check)).toEqual({ msg: ' 2 replies may be guests already on your list.', action: null });
  });
  test('any other notice keeps its words and its button', () => {
    expect(noticeOnGuests('Saved.', check)).toEqual({ msg: 'Saved.', action: check });
    expect(noticeOnGuests(null, null)).toEqual({ msg: null, action: null });
  });
});

describe('group nudges leave both out until the host picks', () => {
  const sent = () => [...marias(), { id: 'g3', name: 'Dee Park', email: 'dp@example.com' }]
    .map((g) => ({ ...g, email: g.email || g.id + '@example.com', invitedAt: '2026-12-01T10:00:00Z' }));
  const ids = (r) => [...r.email, ...r.text].map((x) => x.id);
  const plan = (guests) => ({ ...ev(guests), date: '2027-03-01' });

  test('the group and a selection skip them; asking for one by name does not', () => {
    const guests = merge(sent(), reply()).guests;
    expect(ids(nudgeRecipients(plan(guests)))).toEqual(['g3']);
    expect(ids(nudgeRecipients(plan(guests), undefined, { only: ['g1', 'g2', 'g3'] }))).toEqual(['g3']);
    expect(ids(nudgeRecipients(plan(guests), undefined, { only: 'g1' }))).toEqual(['g1']);
    expect(ids(nudgeRecipients(plan(confirmSameGuest(guests, 'g-rsvp-k1', 'g1'))))).toEqual(['g2', 'g3']);
  });
});
