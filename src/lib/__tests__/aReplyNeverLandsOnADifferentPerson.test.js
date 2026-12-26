// A reply from "Maria Lopez" landed on Maria Chen's row, even with Maria Lopez
// on the list (12/26/2026). The guest-reply path alone is narrowed: the name
// ladder (helpers, playbooks, sent helper links) is unchanged.
import { matchGuestIndexByName, replyGuestMatch, mergeGuestReplies } from '../guestMerge';

const rows = (...names) => names.map((name, i) => ({ id: 'r' + i, name, rsvp: '' }));
const hit = (list, name, extra) => { const { ix } = replyGuestMatch(list, { name, ...extra }); return ix < 0 ? null : list[ix].name; };

describe('an exact full-name row beats a first-name match', () => {
  test.each([
    ['Maria Lopez', rows('Maria Chen', 'Maria Lopez'), 'Maria Lopez'],
    ['Maria Lopez', rows('Maria', 'Maria Lopez'), 'Maria Lopez'],
    ['John Smith Jr.', rows('John Smith Sr', 'John Smith Jr'), 'John Smith Jr'],
    ['John Smith', rows('John Smith Jr', 'John Smith'), 'John Smith'],
  ])('%s', (name, list, want) => { expect(hit(list, name)).toBe(want); });

  test('a confirmed alias too', () => {
    const list = [...rows('Maria'), { id: 'x', name: 'Mia Ortiz', aka: ['maria lopez'] }];
    expect(hit(list, 'Maria Lopez')).toBe('Mia Ortiz');
  });
});

describe('a different person’s row is never taken', () => {
  test.each([
    ['Maria Lopez', 'Maria Chen'],
    ['Maria L.', 'Maria Chen'],
    ['Uncle Bob', 'Uncle Ray'],
    ['John Smith Jr', 'John Smith Sr'],
    ['John Smith Sr.', 'John Smith, Jr.'],
    ['Ray Smith Jr', 'Ray Smith Sr.'],
  ])('%s is not %s', (name, row) => { expect(hit(rows(row), name)).toBeNull(); });

  test('her reply and allergies leave the other row untouched', () => {
    const [chen] = rows('Maria Chen');
    const { guests, added } = mergeGuestReplies([chen], [{ name: 'Maria Lopez', rsvp: 'Yes', allergens: ['peanut'] }]);
    expect(guests[0]).toBe(chen);
    expect(added).toBe(1);
    expect(guests[1]).toMatchObject({ name: 'Maria Lopez', allergens: ['peanut'] });
  });

  test('Jr and Sr stay apart on a shared email or phone', () => {
    const sr = [{ id: 'sr', name: 'Ray Smith Sr', email: 'ray@example.com', phone: '555-010-0101' }];
    expect(hit(sr, 'Ray Smith Jr', { email: 'ray@example.com' })).toBeNull();
    expect(hit(sr, 'Ray Smith Jr', { phone: '555-010-0101' })).toBeNull();
  });

  test('another last name with her own email still finds her row (a married name)', () => {
    const list = [{ id: 'c', name: 'Maria Chen', email: 'mc@example.com' }];
    expect(hit(list, 'Maria Lopez', { email: 'mc@example.com' })).toBe('Maria Chen');
  });

  test('nor does a shared email hand a passed-over reply to a pair row', () => {
    const list = [{ id: 'c', name: 'Maria Chen' }, { id: 'p', name: 'Maria Ortiz & Bob Lee', email: 'bl@example.com' }];
    expect(hit(list, 'Maria Lopez', { email: 'bl@example.com' })).toBeNull();
  });

  test('the next first-name row that could be them is still found', () => {
    expect(hit(rows('Maria Chen', 'Maria'), 'Maria Lopez')).toBe('Maria');
    expect(hit(rows('John Smith Sr', 'John Smith Jr'), 'John Smith Jr.')).toBe('John Smith Jr');
  });

  test('a passed-over row never hands the reply to a pair row instead', () => {
    expect(hit(rows('Maria Chen', 'Maria Ortiz and Bob Lee'), 'Maria Lopez')).toBeNull();
  });
});

describe('everything else matches as the name ladder does', () => {
  test.each([
    ['Maria Chen', 'Maria Chen and Bob Lee'],
    ['Ryan Smith', 'Ryan & Nicole'],
    ['Diane Reed', 'Diane Reed & family'],
    ['Diane Reed', 'Diane Reed and family'],
    ['Maria Lopez', 'Maria Chen, Bob Lee'],
    ['Diane Lopez', 'Diane Reed (and family)'],
    ['Mary Beth', 'Mary Beth Jones'],
    ['Maria Lopez Garcia', 'Maria Lopez'],
    ['Maria Cruz', 'Maria de la Cruz'],
    ['Maria Reyes', 'Maria Reyes-Ortiz'],
    ['Maria C.', 'Maria Chen'],
    ['Maria', 'Maria Chen'],
    ['Maria Chen', 'Maria'],
    ['Maria Chen +1', 'Maria Chen'],
    ['Ryan Smith MD', 'Ryan Smith'],
    ['John Smith', 'John Smith Sr'],
    ['John Smith III', 'John Smith Jr'],
    ['Ryan Smith PhD', 'Ryan Smith MD'],
    ['John Smith III', 'John Smith II'],
    ['John Smith 3rd', 'John Smith'],
    ['John Smith', 'John Smith 3rd'],
    ['Jose Nunez', 'José Núñez'],
    ['Soren Orsted', 'Søren Ørsted'],
    ['Maria OBrien', 'Maria O’Brien'],
    ['राम कुमार', 'राम कमर'],
    ['Борис Ким', 'Борис Петров'],
    ['Maria Lopez', 'Maria Чен'],
  ])('%s on %s', (name, row) => {
    const list = rows(row);
    expect(replyGuestMatch(list, { name }).ix).toBe(matchGuestIndexByName(list, name));
  });

  test('the ladder itself, which helper links read, is unchanged', () => {
    expect(matchGuestIndexByName(rows('Maria Chen', 'Maria Lopez'), 'Maria Lopez')).toBe(0);
    expect(matchGuestIndexByName(rows('Ray Smith Sr'), 'Ray Smith Jr.')).toBe(-1);
  });
});

describe('a passed-over reply reaches by contact only a row with her first name', () => {
  const contact = { email: 'h@example.com', phone: '555-010-0101' };
  test.each([
    ['Maria Lopez', ['Maria Chen'], 'Bob Lee'],
    ['John Smith Jr', ['John Smith Sr'], 'Linda Smith'],
    ['Maria Lopez', ['Maria Chen'], 'Борис Ким'],
  ])('%s never takes %s’s neighbor on a shared email or phone', (name, others, holder) => {
    for (const key of ['email', 'phone']) {
      const list = [...rows(...others), { id: 'h', name: holder, rsvp: 'Yes', allergens: ['peanut'], [key]: contact[key] }];
      expect(hit(list, name, { [key]: contact[key] })).toBeNull();
      const reply = { name, rsvp: 'No', allergens: ['egg'], [key]: contact[key] };
      const { guests, added } = mergeGuestReplies(list, [reply]);
      expect(guests[list.length - 1]).toBe(list[list.length - 1]);
      expect(added).toBe(1);
      const gone = mergeGuestReplies(list, [{ ...reply, withdrawn: true }]);
      expect(gone.guests[list.length - 1]).toBe(list[list.length - 1]);
    }
  });

  test('her first name on that row still finds it, unless Jr and Sr clash', () => {
    const other = [{ id: 'c', name: 'Maria Chen' }, { id: 'o', name: 'Maria Ortiz', email: contact.email }];
    expect(hit(other, 'Maria Lopez', { email: contact.email })).toBe('Maria Ortiz');
    const sr = [{ id: 'c', name: 'John Adams' }, { id: 's', name: 'John Smith Sr', email: contact.email }];
    expect(hit(sr, 'John Smith Jr', { email: contact.email })).toBeNull();
  });
});

describe('a last name spaced differently is the same last name', () => {
  test.each([
    ['Maria Delacruz', 'Maria De La Cruz'],
    ['Maria De La Cruz', 'Maria Delacruz'],
    ['Anna Vandyke', 'Anna Van Dyke'],
    ['John McDonald', 'John Mc Donald'],
    ['Maria Anne Delacruz', 'Maria De La Cruz'],
  ])('%s is %s', (name, row) => {
    expect(hit(rows(row), name)).toBe(row);
  });
});
