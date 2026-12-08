// ─── THE BROWSER AGAINST THE SERVER'S REAL ANSWERS (12/8/2026) ───────────────
// backend/tests/fixtures/receipt_parse_contract.json holds the response shapes
// POST /api/ai/parse-receipt really sends; a backend test fails if the route
// stops producing them. These feed the same file to the browser's readingFrom and
// parseReceiptPhoto, so a rename on either side (checks_out, reason, lines_truncated)
// fails a test instead of silently breaking the sheet.
import fs from 'fs';
import path from 'path';

const CONTRACT = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../backend/tests/fixtures/receipt_parse_contract.json'), 'utf8'));

describe('readingFrom takes the real 200 body', () => {
  const { readingFrom } = require('../receiptPhoto');
  test('every figure, the lines and the server\'s own check come through', () => {
    const r = readingFrom(CONTRACT.ok_200);
    expect(r).toMatchObject({ store: 'Harris Teeter', date: '2026-12-05', subtotal: 52.1, tax: 3.3, total: 55.4, truncated: false, checksOut: true });
    expect(r.lines).toEqual([{ name: 'Chicken wings', qty: 2, amount: 24 }, { name: 'Chips', qty: null, amount: 28.1 }]);
  });
  test('checks_out false and null survive, and are not read as true', () => {
    const body = (v) => ({ ...CONTRACT.ok_200, receipt: { ...CONTRACT.ok_200.receipt, checks_out: v } });
    expect(readingFrom(body(false)).checksOut).toBe(false);
    expect(readingFrom(body(null)).checksOut).toBeNull();
  });
  test('none of the real error bodies is a reading', () => {
    for (const k of ['no_total_422', 'not_dollars_422', 'not_configured_503', 'rate_limited_429']) expect(readingFrom(CONTRACT[k])).toBeNull();
  });
});

describe('parseReceiptPhoto over the real statuses and bodies', () => {
  const realFetch = global.fetch;
  let parseReceiptPhoto;
  beforeEach(() => {
    jest.resetModules();
    process.env.REACT_APP_API_BASE_URL = 'https://api.test';
    jest.doMock('../apiAuth', () => ({ authHeaders: async () => ({ 'Content-Type': 'application/json' }) }));
    ({ parseReceiptPhoto } = require('../aiProxy'));
  });
  afterEach(() => { global.fetch = realFetch; delete process.env.REACT_APP_API_BASE_URL; jest.dontMock('../apiAuth'); });
  const answer = (key) => { global.fetch = jest.fn(async () => ({ ok: CONTRACT.statuses[key] < 400, status: CONTRACT.statuses[key], json: async () => CONTRACT[key] })); };

  test('the 200 body comes back whole and reads', async () => {
    answer('ok_200');
    const data = await parseReceiptPhoto({ base64: 'AAAA' });
    expect(require('../receiptPhoto').readingFrom(data).total).toBe(55.4);
  });
  test.each(['no_total_422', 'not_dollars_422', 'not_configured_503', 'rate_limited_429'])('%s throws the server\'s own words', async (key) => {
    answer(key);
    await expect(parseReceiptPhoto({ base64: 'AAAA' })).rejects.toThrow(CONTRACT[key].reason);
  });
});
