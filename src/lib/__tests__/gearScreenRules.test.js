// The approved Gear split (owner 12/28/2026: GEAR.md and WHO-GOT-IT.md items 6-7 and the money rule).
import { borrowedList } from '../borrowedList';
import { gearGroups } from '../gear';
import { playbookCapacity } from '../playbooks';
import { bringRows } from '../bringRows';
import { spacePathState, SPACE_PART } from '../partPathsB';
import { resolveRoute } from '../routeResolver';
import { searchPlaces } from '../../../hostv2/src/searchIndex';

const base = (over = {}) => ({ id: 'e1', type: 'Cookout', name: 'Cookout', date: '2027-06-12', guestCount: 12, guestCountSource: 'host', ...over });
const cap = (ev) => playbookCapacity(ev);
const pricedKey = (ev) => cap(ev).items.find((i) => !i.skipped && i.costHigh > 0).key;

describe('money: gear a helper brings stays in the total until confirmed, then drops out', () => {
  const ev = base(); const key = pricedKey(ev);
  const before = cap(ev).costHigh;
  const line = cap(ev).items.find((i) => i.key === key).costHigh;
  test('named, not confirmed: still counted', () => {
    expect(cap({ ...ev, capacityHelpers: { [key]: 'Ben Cole' } }).costHigh).toBe(before);
  });
  test('confirmed: out of the total, and not counted as bought', () => {
    const c = cap({ ...ev, capacityHelpers: { [key]: 'Ben Cole' }, helperConfirmed: { [key]: true } });
    expect(c.costHigh).toBe(before - line);
    expect(c.boughtHigh).toBe(0);
  });
  test('confirmed but already bought stays counted as spent', () => {
    const c = cap({ ...ev, capacityHelpers: { [key]: 'Ben Cole' }, helperConfirmed: { [key]: true }, capacityChecked: { [key]: true } });
    expect(c.costHigh).toBe(before);
  });
  test('a confirm with nobody named changes nothing', () => {
    expect(cap({ ...ev, helperConfirmed: { [key]: true } }).costHigh).toBe(before);
  });
});

describe('each item is in one group; covered once confirmed', () => {
  const ev = base(); const [a, b, c] = bringRows(ev, cap(ev)).map((r) => r.key);
  const plan = { ...ev, capacityHelpers: { [a]: 'Ben Cole', [b]: 'Lee Plain' }, helperConfirmed: { [b]: true } };
  const g = gearGroups(plan, cap(plan));
  test('brought, covered, still to get', () => {
    expect(g.brought.map((r) => r.key)).toEqual([a]);
    expect(g.covered.map((r) => r.key)).toEqual([b]);
    expect(g.toGet.map((r) => r.key)).toContain(c);
    expect(g.total).toBe(g.toGet.length + g.brought.length + g.covered.length);
  });
});

describe('what a helper brings is "Not back" only from the day itself', () => {
  const ev = base({ capacityHelpers: { canopies: 'Ben Cole' }, borrowed: [{ id: 'b1', what: 'Coffee urn', from: 'Ana Ruiz' }] });
  test('before the day: only what the host noted as borrowed', () => {
    expect(borrowedList(ev, {}, '2027-06-11').rows.map((r) => r.what)).toEqual(['Coffee urn']);
  });
  test('from the day on', () => {
    expect(borrowedList(ev, {}, '2027-06-12').rows.map((r) => r.from)).toEqual(['Ben Cole', 'Ana Ruiz']);
  });
  test('a return already recorded stays listed', () => {
    const done = { ...ev, borrowed: [{ id: 'cap:canopies', helperKey: 'canopies', returned: true }] };
    expect(borrowedList(done, {}, '2027-06-01').total).toBe(1);
  });
});

describe('About the place moves to Venue', () => {
  test('the place notes are not a step of Gear', () => {
    expect(SPACE_PART.steps.map((s) => s.k)).not.toContain('place');
    expect(spacePathState(base(), { capacity: cap(base()) }).bring.left).toBeGreaterThan(0);
  });
  test.each([['parking-notes', 'parking'], ['loadin-notes', 'loadIn'], ['venue-contact', 'contact'], ['house-rules', 'rules']])('%s lands on About the place', (ff, focus) => {
    expect(resolveRoute({ tab: 'Event Details', focusField: ff })).toMatchObject({ kind: 'about-place', focus });
  });
  test('search: the place words find Venue, the gear words find Gear', () => {
    const rows = [{ k: 'venue', label: 'Venue', sub: '' }, { k: 'space', label: 'Gear', sub: '' }];
    const all = searchPlaces({ event: base(), rows });
    const words = (k) => String((all.find((x) => x.k === k) || {}).words);
    ['parking', 'load-in', 'indoors', 'outside', 'destination'].forEach((w) => expect(words('venue')).toContain(w));
    ['space', 'rentals', 'supplies', 'borrowed', 'tables', 'chairs'].forEach((w) => expect(words('space')).toContain(w));
  });
});
