// ─── A RECEIPT PHOTO IS A DRAFT (12/8/2026) ──────────────────────────────────
// A model reads a receipt photo; the reading may fill the total and the store
// only where the host has not typed, never saves, and what is saved is always
// the total FIELD she can edit. These pin that rule and the client's refusal of
// a reply that is not a clean reading.
import { applyReceiptRead, readingFrom, readNote, totalText, fitWithin, READ_NOTE } from '../receiptPhoto';
import { receiptSave } from '../shoppingSpent';
import { playbookFoodPlan } from '../playbooks';
import { shoppingLineCost } from '../shoppingSpent';

const READING = { store: 'Harris Teeter', date: '2026-12-05', subtotal: 52.1, tax: 3.3, total: 55.4,
  lines: [{ name: 'Wings', qty: 2, amount: 24 }, { name: 'Chips', qty: null, amount: 4.5 }], truncated: false };
const ok = (receipt) => ({ ok: true, receipt });
const empty = { total: '', store: null, lineIds: ['a'], notOn: false, not: '', receiptId: null };

describe('applyReceiptRead: only into fields she has not typed', () => {
  test('fills an empty total and store, and says which', () => {
    const { patch, filled } = applyReceiptRead(empty, READING);
    expect(patch.total).toBe('55.40');
    expect(patch.store).toBe('Harris Teeter');
    expect(filled).toEqual(['total', 'store']);
    expect(patch.read.lines).toHaveLength(2);
  });
  test('never overwrites a total she typed', () => {
    const { patch, filled } = applyReceiptRead({ ...empty, total: '60' }, READING);
    expect('total' in patch).toBe(false);
    expect(filled).toEqual(['store']);
  });
  test('never overwrites a store she chose for the run', () => {
    const { patch, filled } = applyReceiptRead({ ...empty, store: 'Butcher' }, READING);
    expect('store' in patch).toBe(false);
    expect(filled).toEqual(['total']);
  });
  test('typed both: nothing is filled, the reading is only kept to check against', () => {
    const { patch, filled } = applyReceiptRead({ ...empty, total: '60', store: 'Butcher' }, READING);
    expect(Object.keys(patch)).toEqual(['read']);
    expect(filled).toEqual([]);
    expect(readNote(filled)).toMatch(/left as it is/);
  });
  test('the patch touches nothing but total, store and read (her other fields stay)', () => {
    const { patch } = applyReceiptRead({ ...empty, notOn: true, not: '5', lineIds: ['a', 'b'] }, READING);
    expect(Object.keys(patch).sort()).toEqual(['read', 'store', 'total']);
  });
  test('a retake replaces what its own reading filled, not what she edited since', () => {
    const first = applyReceiptRead(empty, READING);
    const d1 = { ...empty, ...first.patch };
    const second = applyReceiptRead(d1, { ...READING, total: 61.25, store: 'Giant' });
    expect(second.patch.total).toBe('61.25');
    expect(second.patch.store).toBe('Giant');
    const d2 = { ...d1, total: '58' }; // she edited the total
    const third = applyReceiptRead(d2, { ...READING, total: 70 });
    expect('total' in third.patch).toBe(false);
  });
  test('a retake that left a field alone still remembers the fill, so a third photo knows it', () => {
    const d1 = { ...empty, ...applyReceiptRead(empty, READING).patch };
    const d2 = { ...d1, store: 'Giant' }; // she typed a store over the reading's
    const second = applyReceiptRead(d2, { ...READING, total: 61 });
    expect(second.patch.read.filled.total).toBe('61');
    const d3 = { ...d2, ...second.patch };
    expect(applyReceiptRead(d3, { ...READING, total: 62 }).patch.total).toBe('62');
  });
});

describe('what is saved is the field, never the raw reading', () => {
  const PLAN = { id: 'rp', type: 'Birthday Party', date: '2099-03-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
  const list = playbookFoodPlan(PLAN, { priceFactor: 1 }).list.filter((i) => shoppingLineCost(i) > 0 && !i.friendBrings && !i.broughtByCommunity && !i.excludeFromFoodTotal);
  const run = list.slice(0, 3).map((i) => i.id);
  const ev = { ...PLAN, foodGot: Object.fromEntries(run.map((id) => [id, true])) };
  const plan = playbookFoodPlan(ev, { priceFactor: 1 });
  test('a prefilled total she then edits saves as her edit', () => {
    const d = { ...empty, lineIds: run, ...applyReceiptRead(empty, READING).patch };
    expect(d.total).toBe('55.40');
    const edited = { ...d, total: '52.50' };
    const r = receiptSave(ev, plan, { id: 'rc-1', store: edited.store, at: 'x', total: edited.total, notForParty: 0, lineIds: edited.lineIds });
    expect(r.ok).toBe(true);
    expect(r.record.total).toBe(52.5);
    expect(r.forParty).toBe(52.5);
    expect(r.record.store).toBe('Harris Teeter');
  });
});

describe('readingFrom refuses a reply that is not a clean reading', () => {
  test('a good body maps to a reading', () => {
    expect(readingFrom(ok({ ...READING, lines_truncated: false }))).toMatchObject({ total: 55.4, store: 'Harris Teeter' });
  });
  test.each([
    [null], [{}], [{ ok: false }], [{ ok: true }], [ok({ total: null, lines: [] })], [ok({ total: 0, lines: [] })],
    [ok({ total: -3, lines: [] })], [ok({ total: NaN, lines: [] })], [ok({ total: '55.40', lines: [] })], [ok({ total: Infinity })],
  ])('%j gives null', (body) => { expect(readingFrom(body)).toBeNull(); });
  test('a line that is not a name and a figure is dropped, not shown', () => {
    const r = readingFrom(ok({ total: 10, lines: [{ name: 'Chips', amount: 4 }, { name: '', amount: 2 }, { name: 'Odd', amount: -1 }, { amount: 3 }, null] }));
    expect(r.lines).toEqual([{ name: 'Chips', qty: null, amount: 4 }]);
  });
});

describe('small rules', () => {
  test('total text matches the sheet: whole stays whole, cents show two places', () => {
    expect(totalText(60)).toBe('60'); expect(totalText(55.4)).toBe('55.40'); expect(totalText('x')).toBe('');
  });
  test('the photo is shrunk to 1600px on its long side and never enlarged', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
  test('the note says a model read it and that she checks it', () => {
    expect(READ_NOTE).toMatch(/model/); expect(READ_NOTE).toMatch(/Check it against the receipt/);
    expect(readNote(['total'])).toBe(READ_NOTE);
  });
});

// ─── the photo kept with a receipt is a PATH on the record, never bytes ──────
import { receiptDelete } from '../shoppingSpent';
import { duplicateEvent } from '../duplicateEvent';

describe('a kept photo is a path on the receipt', () => {
  const PLAN = { id: 'rp2', type: 'Birthday Party', date: '2099-03-10', guestCount: 12, guestCountSource: 'host', guestMode: 'count', guests: [], budget: [], vendors: [], totalBudget: 300, foodChoices: { food_style: 'Cook/grill yourself' } };
  const lines = playbookFoodPlan(PLAN, { priceFactor: 1 }).list.filter((i) => shoppingLineCost(i) > 0 && !i.friendBrings && !i.broughtByCommunity && !i.excludeFromFoodTotal);
  const run = lines.slice(0, 3).map((i) => i.id);
  const ev = { ...PLAN, foodGot: Object.fromEntries(run.map((id) => [id, true])) };
  const plan = playbookFoodPlan(ev, { priceFactor: 1 });
  const P = 'receipts/rp2/00000000-0000-4000-8000-000000000001.jpg';
  const save = (e, photo) => receiptSave(e, playbookFoodPlan(e, { priceFactor: 1 }), { id: 'rc-1', store: 'S', at: 'x', total: 50, lineIds: run, photo });

  test('the record carries the path as a string and nothing else about the photo', () => {
    const r = save(ev, P);
    expect(r.record.photo).toBe(P);
    expect(Object.keys(r.record).sort()).toEqual(['at', 'id', 'lineIds', 'notForParty', 'photo', 'store', 'total']);
  });
  test('with no photo the record is exactly as it was before photos', () => {
    expect('photo' in save(ev, undefined).record).toBe(false);
    expect('photo' in save(ev, null).record).toBe(false);
    expect('photo' in save(ev, { bytes: 'x' }).record).toBe(false);   // only a path is kept
  });
  test('Edit keeps the path, and Remove photo (no path) drops it while the receipt stays', () => {
    const e1 = { ...ev, ...save(ev, P).patch };
    expect(save(e1, P).record.photo).toBe(P);
    const e2 = { ...e1, ...save(e1, null).patch };
    expect(e2.foodReceipts).toHaveLength(1);
    expect('photo' in e2.foodReceipts[0]).toBe(false);
    expect(e2.foodReceipts[0].total).toBe(50);
  });
  test('deleting the receipt takes its photo path with it (the file goes in the nightly sweep)', () => {
    const e1 = { ...ev, ...save(ev, P).patch };
    const d = receiptDelete(e1, 'rc-1');
    expect(d.patch.foodReceipts).toEqual([]);
    expect(JSON.stringify(d.patch)).not.toContain(P);
  });
  test('a copy of the plan carries no receipt, so no photo path rides to another plan', () => {
    const e1 = { ...ev, ...save(ev, P).patch };
    const copy = duplicateEvent(e1, { id: 'new-1' });
    expect(JSON.stringify(copy)).not.toContain(P);
    expect(copy.foodReceipts).toBeUndefined();
  });
});

// ─── The independent review (12/8/2026) ──────────────────────────────────────
const { photoTotalState, checkNote, cannotOpen } = require('../receiptPhoto');

describe('S1: the total on the photo against the total she typed', () => {
  const r = { total: 55.4 };
  test('says same, differs, blank or none', () => {
    expect(photoTotalState('55.40', r)).toBe('same');
    expect(photoTotalState('$55.4', r)).toBe('same');
    expect(photoTotalState('1,055.40', r)).toBe('differs');
    expect(photoTotalState('60', r)).toBe('differs');
    expect(photoTotalState('', r)).toBe('blank');
    expect(photoTotalState('abc', r)).toBe('blank');
    expect(photoTotalState('55.40', null)).toBe('none');
  });
  test('a figure a cent off is a mismatch, not a rounding pass', () => {
    expect(photoTotalState('55.41', r)).toBe('differs');
  });
  test('the arithmetic note appears only when the server said the figures do not add up', () => {
    expect(checkNote({ checksOut: false })).toMatch(/don’t add up/);
    expect(checkNote({ checksOut: true })).toBeNull();
    expect(checkNote({ checksOut: null })).toBeNull();
    expect(checkNote(null)).toBeNull();
  });
});

describe('N2: the cannot-open sentence names a format only when it is true', () => {
  test('HEIC is named for a HEIC file; nothing is claimed for any other', () => {
    expect(cannotOpen({ type: 'image/heic', name: 'a.heic' })).toMatch(/HEIC/);
    expect(cannotOpen({ type: '', name: 'IMG_1.HEIF' })).toMatch(/HEIC/);
    for (const f of [{ type: 'image/jpeg', name: 'a.jpg' }, { type: 'image/png', name: 'a.png' }, null, {}]) {
      expect(cannotOpen(f)).toBe('We couldn’t open that photo. Try another, or type the total.');
    }
  });
});

describe('B2: receiptReadAvailable asks the server once, and only a yes shows the button', () => {
  const realFetch = global.fetch;
  let mod;
  beforeEach(() => { jest.resetModules(); process.env.REACT_APP_API_BASE_URL = 'https://api.test'; mod = require('../aiProxy'); });
  afterEach(() => { global.fetch = realFetch; delete process.env.REACT_APP_API_BASE_URL; });
  const status = (body, ok = true) => { global.fetch = jest.fn(async () => ({ ok, json: async () => body })); };

  test('true only when receipt_parse is true, and fetched once however often it is asked', async () => {
    status({ ok: true, receipt_parse: true });
    expect(await mod.receiptReadAvailable()).toBe(true);
    expect(await mod.receiptReadAvailable()).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch.mock.calls[0][0]).toBe('https://api.test/api/ai/status');
  });
  test.each([[{ ok: true }], [{ receipt_parse: false }], [{ receipt_parse: 'yes' }], [null]])('%j is a no', async (body) => {
    status(body);
    expect(await mod.receiptReadAvailable()).toBe(false);
  });
  test('an answer of no is remembered; a request that got no answer is asked again next time', async () => {
    status({ receipt_parse: false });
    await mod.receiptReadAvailable(); await mod.receiptReadAvailable();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    mod._resetReceiptReadAvailableForTests();
    global.fetch = jest.fn(async () => { throw new Error('offline'); });
    expect(await mod.receiptReadAvailable()).toBe(false);
    status({ receipt_parse: true });
    expect(await mod.receiptReadAvailable()).toBe(true);
  });
});
