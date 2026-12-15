// Independent score 12/15/2026, item 3: deposit and pay-by took anything and wrote it into the note to guests.
const { checkTypedDeposit, checkPayBy, dollarsText, stayTotals } = require('../lodgingIntel');
const { draftLodgingNote } = require('../doItForMe');

const OPTS = { each: 400, total: 3200 };
describe('the deposit each person puts down', () => {
  test.each([['-5'], ['1e3'], ['abc'], ['12abc'], ['1.2.3'], ['$$5'], ['0'], ['5,00']])('%s is refused with a plain line', (v) => {
    const r = checkTypedDeposit(v, OPTS);
    expect(r.value).toBeNull(); expect(r.error).toMatch(/dollars|above zero/i);
  });
  test('more than the whole stay is refused', () => {
    const r = checkTypedDeposit('4000', OPTS);
    expect(r.value).toBeNull(); expect(r.error).toMatch(/more than the whole stay/i);
  });
  test('more than one share is saved with a warning, not blocked', () => {
    const r = checkTypedDeposit('900', OPTS);
    expect(r.value).toBe(900); expect(r.warn).toMatch(/more than each person.s share/i); expect(r.error).toBe('');
  });
  test.each([['250', 250], ['$250', 250], ['1,000.50', 1000.5], ['99.9', 99.9]])('%s is %s', (v, n) => {
    expect(checkTypedDeposit(v, { each: null, total: null }).value).toBe(n);
  });
  test('blank clears it without an error', () => { expect(checkTypedDeposit('  ', OPTS)).toEqual({ value: null, error: '', warn: '' }); });
});

describe('the day the share is due', () => {
  test('a past day is refused; today and later are kept; junk is refused', () => {
    expect(checkPayBy('2026-12-01', '2026-12-15').error).toMatch(/passed/);
    expect(checkPayBy('2026-12-15', '2026-12-15').value).toBe('2026-12-15');
    expect(checkPayBy('2027-01-15', '2026-12-15').value).toBe('2027-01-15');
    expect(checkPayBy('2027-13-45', '2026-12-15').error).toMatch(/real date/);
    expect(checkPayBy('', '2026-12-15')).toEqual({ value: '', error: '' });
  });
});

describe('what reaches the guest note', () => {
  const HOUSE = (lo) => ({ id: 'h', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09', guestCount: 8,
    foodChoices: { dest_lodging: 'We are renting a house' }, lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation', totalCost: 3200, ...lo } });
  test('cents are two places, whole dollars plain', () => {
    expect(dollarsText(1000.5)).toBe('$1,000.50'); expect(dollarsText(250)).toBe('$250'); expect(dollarsText(1000)).toBe('$1,000');
    expect(draftLodgingNote(HOUSE({ depositEach: 1000.5, payBy: '2027-02-01' })).body).toMatch(/\$1,000\.50 deposit is due by/);
  });
  test('a saved deposit above the whole stay is not repeated to guests', () => {
    expect(stayTotals(HOUSE({ depositEach: 9000 })).deposit).toBeNull();
    expect(draftLodgingNote(HOUSE({ depositEach: 9000 })).body).not.toMatch(/9,000/);
  });
});
