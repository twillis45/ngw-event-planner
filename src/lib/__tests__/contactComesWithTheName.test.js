// ─── CONTACT COMES WITH THE NAME (owner, 12/5/2026: "For guest workflow
// inputting contact info should come with or around inputting the names";
// renders approved, items 1–4) ───────────────────────────────────────────────
// The class: a guest's name and how to reach them were entered in different
// places, and an email or phone typed with a name was saved INTO the name
// ("Sam Ortiz, (240) 555-0142" became one guest's name, with no phone).
// One source, lib/guestEdits: guestLine reads "name, then email or phone";
// addNamesEdit saves what it reads, for the Guests kit and the frozen
// ?guests=old sheet alike. A name alone always saves; contact that doesn't look
// right is kept as typed, with contactFormat's own plain line.
// Made-up people: @example.com addresses and 555-01XX numbers.
import { guestLine, addNamesEdit, addPreview, guestContactEdit } from '../guestEdits';
import { guestReachTag } from '../guestRows';

const ev = (o = {}) => ({ id: 'e1', type: 'Dinner Party', guestEstimate: 12, guestMode: 'list', guests: [], ...o });
const NOW = 1764950400000;

describe('guestLine reads a name, then an email or phone', () => {
  test.each([
    ['Sam Ortiz, (240) 555-0142', { name: 'Sam Ortiz', email: '', phone: '(240) 555-0142', problem: null }],
    ['Pat Kim\tpat.kim@example.com', { name: 'Pat Kim', email: 'pat.kim@example.com', phone: '', problem: null }],
    ['Pat Kim; PAT.KIM@EXAMPLE.COM', { name: 'Pat Kim', email: 'PAT.KIM@example.com', phone: '', problem: null }],
    ['Jamie Lee, 240.555.0143', { name: 'Jamie Lee', email: '', phone: '(240) 555-0143', problem: null }],
    ['Smith, John', { name: 'Smith, John', email: '', phone: '', problem: null }],
    ['Jamie Lee', { name: 'Jamie Lee', email: '', phone: '', problem: null }],
    ['  Jamie Lee  ,  jamie.lee@example.com ', { name: 'Jamie Lee', email: 'jamie.lee@example.com', phone: '', problem: null }],
  ])('%s', (line, want) => {
    expect(guestLine(line)).toEqual(want);
  });

  test('contact that does not look right is kept as typed, with one plain line', () => {
    expect(guestLine('Alex Moss, 240-555-01')).toEqual({ name: 'Alex Moss', email: '', phone: '240-555-01', problem: 'That number looks short; it needs 10 digits.' });
    expect(guestLine('Jamie Lee, jamie.lee@example')).toEqual({ name: 'Jamie Lee', email: 'jamie.lee@example', phone: '', problem: 'That email needs an ending, like .com.' });
  });

  test('both an email and a phone on one line are both kept', () => {
    expect(guestLine('Robin Diaz, robin.diaz@example.com, (240) 555-0144')).toEqual({ name: 'Robin Diaz', email: 'robin.diaz@example.com', phone: '(240) 555-0144', problem: null });
  });

  test('a line with no name has no name', () => {
    expect(guestLine('jamie.lee@example.com').name).toBe('');
  });
});

describe('addNamesEdit saves what guestLine reads', () => {
  test('a pasted list: clean names, each contact on its guest', () => {
    const ed = addNamesEdit(ev(), ['Sam Ortiz, (240) 555-0142', 'Pat Kim\tpat.kim@example.com', 'Jamie Lee'], { now: NOW });
    expect(ed.patch.guests.map((g) => [g.name, g.email || '', g.phone || ''])).toEqual([
      ['Sam Ortiz', '', '(240) 555-0142'],
      ['Pat Kim', 'pat.kim@example.com', ''],
      ['Jamie Lee', '', ''],
    ]);
    // The line she knows, unchanged: a name alone still saves.
    expect(ed.msg).toMatch(/^Added 3 people\./);
  });

  test('a couple with a phone is still two guests; the phone is on the first', () => {
    const ed = addNamesEdit(ev(), ['Riley and Jo Park, 240-555-0177'], { now: NOW });
    const gs = ed.patch.guests;
    expect(gs.map((g) => g.name)).toEqual(['Riley Park', 'Jo Park']);
    expect(gs[0].coupleId).toBeTruthy();
    expect(gs[0].coupleId).toBe(gs[1].coupleId);
    expect(gs[0].phone).toBe('(240) 555-0177');
    expect(gs[1].phone || '').toBe('');
  });

  test('the add box: a name with its own email-or-phone field', () => {
    const a = addNamesEdit(ev(), [{ name: 'Jamie Lee', contact: 'jamie.lee@example.com' }], { now: NOW });
    expect(a.patch.guests[0]).toMatchObject({ name: 'Jamie Lee', email: 'jamie.lee@example.com' });
    const b = addNamesEdit(ev(), [{ name: 'Jamie Lee', contact: '2405550143' }], { now: NOW });
    expect(b.patch.guests[0]).toMatchObject({ name: 'Jamie Lee', phone: '(240) 555-0143' });
    const c = addNamesEdit(ev(), [{ name: 'Jamie Lee', contact: '' }], { now: NOW });
    expect(c.patch.guests[0].name).toBe('Jamie Lee');
    expect(c.patch.guests[0].email || '').toBe('');
    // Not right: kept as typed, never dropped or blocked.
    const d = addNamesEdit(ev(), [{ name: 'Jamie Lee', contact: 'jamie.lee@example' }], { now: NOW });
    expect(d.patch.guests[0]).toMatchObject({ name: 'Jamie Lee', email: 'jamie.lee@example' });
  });

  test('a line with no name adds no one', () => {
    expect(addNamesEdit(ev(), ['jamie.lee@example.com'], { now: NOW })).toBeNull();
  });

  // THE SWEEP: whatever she types, no saved name carries an email, a tab or a phone.
  test('no saved name holds contact', () => {
    const lines = [
      'Sam Ortiz, (240) 555-0142', 'Pat Kim\tpat.kim@example.com', 'Pat Kim; pat.kim@example.com', 'Riley and Jo Park, 240-555-0177',
      'Alex Moss, 240-555-01', 'Robin Diaz, robin.diaz@example.com, (240) 555-0144', 'Casey Moore,+44 20 7946 0958', 'Avery Kim , 240 555 0145',
    ];
    const gs = addNamesEdit(ev(), lines, { now: NOW }).patch.guests;
    for (const g of gs) {
      expect(g.name).not.toMatch(/@|\t/);
      expect(String(g.name).replace(/\D/g, '').length).toBeLessThan(7);
    }
  });
});

describe('the paste preview is what will be added', () => {
  test('one row per guest, with the contact or a plain line', () => {
    const p = addPreview(['Sam Ortiz, (240) 555-0142', 'Riley and Jo Park, 240-555-0177', 'Alex Moss, 240-555-01', 'jamie.lee@example.com']);
    expect(p.count).toBe(4);
    expect(p.rows.map((r) => [r.name, r.line, !!r.warn])).toEqual([
      ['Sam Ortiz', '(240) 555-0142', false],
      ['Riley Park', 'with Jo · (240) 555-0177', false],
      ['Jo Park', 'with Riley · no email or phone yet', false],
      ['Alex Moss', '240-555-01: that number looks short; it needs 10 digits.', true],
    ]);
    expect(p.skipped).toBe(1);
  });
});

describe('the row says when a guest has no way to reach them', () => {
  test('no email or phone: Add email or phone; one that does not look right: Check it', () => {
    expect(guestReachTag({ name: 'Jo Park' })).toEqual({ kind: 'add', text: 'Add email or phone' });
    expect(guestReachTag({ name: 'Alex Moss', phone: '240-555-01' })).toEqual({ kind: 'check', text: 'Check the phone number' });
    expect(guestReachTag({ name: 'Pat Kim', email: 'pat.kim@example' })).toEqual({ kind: 'check', text: 'Check the email' });
    expect(guestReachTag({ name: 'Sam Ortiz', phone: '(240) 555-0142' })).toBeNull();
    expect(guestReachTag({ name: 'Pat Kim', email: 'pat.kim@example.com' })).toBeNull();
    // A guest who can't make it is not chased for contact.
    expect(guestReachTag({ name: 'Bo Reed', rsvp: 'No' })).toBeNull();
  });
});

describe('the send sheet saves contact typed for one guest', () => {
  test('an email or a phone, by what was typed', () => {
    const e = ev({ guests: [{ id: 'g1', name: 'Jamie Lee' }] });
    expect(guestContactEdit(e, 0, 'jamie.lee@example.com').patch.guests[0].email).toBe('jamie.lee@example.com');
    expect(guestContactEdit(e, 0, '240 555 0143').patch.guests[0].phone).toBe('(240) 555-0143');
    expect(guestContactEdit(e, 0, '   ')).toBeNull();
  });
  // Live report 12/8/2026: "+ngwryan@toddwillisphoto.com 2404325614" in the one
  // field was read as one email (it has an @), so the phone was lost.
  test('an email and a phone typed together in the one field are both kept', () => {
    const e = ev({ guests: [{ id: 'g1', name: 'Ryan Willis' }] });
    const g = guestContactEdit(e, 0, '+ngwryan@toddwillisphoto.com 2404325614').patch.guests[0];
    expect(g.email).toBe('+ngwryan@toddwillisphoto.com');
    expect(g.phone).toBe('(240) 432-5614');
    const h = guestContactEdit(e, 0, '240 432 5614, ryan@example.com').patch.guests[0];
    expect(h.email).toBe('ryan@example.com');
    expect(h.phone).toBe('(240) 432-5614');
    // the add box: one guest, both contacts, no warning
    const { entries } = { entries: addNamesEdit(ev({ guests: [] }), [{ name: 'Ryan Willis', contact: '+ngwryan@toddwillisphoto.com 2404325614' }]).patch.guests };
    expect(entries[0].email).toBe('+ngwryan@toddwillisphoto.com');
    expect(entries[0].phone).toBe('(240) 432-5614');
  });
});

// ─── WITH A SPACE, NO COMMA (live check of v2026.12.05.15, 4 of 4) ───────────
// "Ana Diaz ana@example.com" saved the name "Ana Diaz ana@example.com" with no
// email: guestLine only split on a comma, tab or semicolon. A trailing email,
// or a trailing run of phone characters with 7 or more digits (the same rule
// the comma path uses), is the contact with or without a comma before it.
describe('guestLine reads a contact after a space, with no comma', () => {
  test.each([
    ['Ana Diaz ana@example.com', { name: 'Ana Diaz', email: 'ana@example.com', phone: '', problem: null }],
    ['Ben Lee 555-0142', { name: 'Ben Lee', email: '', phone: '555-0142', problem: 'That number looks short; it needs 10 digits.' }],
    ['Cal Ruiz (202) 555-0142', { name: 'Cal Ruiz', email: '', phone: '(202) 555-0142', problem: null }],
    ['Dee Fox 202 555 0142', { name: 'Dee Fox', email: '', phone: '(202) 555-0142', problem: null }],
    ['Eve Park +1 202 555 0142', { name: 'Eve Park', email: '', phone: '(202) 555-0142', problem: null }],
    ['Fay Moss 202-555-0143 fay.moss@example.com', { name: 'Fay Moss', email: 'fay.moss@example.com', phone: '(202) 555-0143', problem: null }],
    // A name alone stays whole.
    ['Mary Ann Lee', { name: 'Mary Ann Lee', email: '', phone: '', problem: null }],
    // A number that isn't phone-shaped stays in the name.
    ['Table 4', { name: 'Table 4', email: '', phone: '', problem: null }],
    ['Room 1204', { name: 'Room 1204', email: '', phone: '', problem: null }],
  ])('%s', (line, want) => {
    expect(guestLine(line)).toEqual(want);
  });

  test('the comma and tab lines read as before', () => {
    expect(guestLine('Ana Diaz, ana@example.com')).toEqual({ name: 'Ana Diaz', email: 'ana@example.com', phone: '', problem: null });
    expect(guestLine('Ben Lee, 555-0142')).toEqual({ name: 'Ben Lee', email: '', phone: '555-0142', problem: 'That number looks short; it needs 10 digits.' });
    expect(guestLine('Ana Diaz\tana@example.com')).toEqual({ name: 'Ana Diaz', email: 'ana@example.com', phone: '', problem: null });
    expect(guestLine('Smith, John')).toEqual({ name: 'Smith, John', email: '', phone: '', problem: null });
  });

  test('the owner\'s lines save the contact apart from the name, and the preview says so', () => {
    const gs = addNamesEdit(ev(), ['Ana Diaz ana@example.com', 'Ben Lee 555-0142'], { now: NOW }).patch.guests;
    expect(gs.map((g) => [g.name, g.email || '', g.phone || ''])).toEqual([['Ana Diaz', 'ana@example.com', ''], ['Ben Lee', '', '555-0142']]);
    const p = addPreview(['Ana Diaz ana@example.com', 'Ben Lee 555-0142']);
    expect(p.rows.map((r) => [r.name, r.line, !!r.warn])).toEqual([
      ['Ana Diaz', 'ana@example.com', false],
      ['Ben Lee', '555-0142: that number looks short; it needs 10 digits.', true],
    ]);
  });
});
