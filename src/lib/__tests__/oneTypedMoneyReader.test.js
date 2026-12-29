// TYPED MONEY HAS ONE READER (12/29/2026). "12,50" saved as $1,250: each money box stripped commas its own way. lib/vendorMoney typedMoney
// reads every one now, and refuses what is not clear. The words are the owner's ("Type it like 12.50 or 1,200.", 12/29/2026).
const fs = require('fs');
const path = require('path');
const { typedMoney, MONEY_HINT } = require('../vendorMoney');
const { tripMoney } = require('../tripBudget');
const { receiptSplit } = require('../shoppingSpent');

test('clear amounts are read as typed', () => {
  const read = { '12.50': 12.5, '$1,200': 1200, '1,200.50': 1200.5, '$ 40': 40, '.5': 0.5, '12.': 12, 0: 0 };
  for (const [typed, n] of Object.entries(read)) expect([typed, typedMoney(typed)]).toEqual([typed, n]);
  expect(typedMoney('')).toBe('');
  expect(typedMoney(4800.5)).toBe(4800.5);
});

test('unclear amounts are refused, never guessed', () => {
  for (const typed of ['12,50', '1,20', '12,5', '1.200,50', '-5', '12.345', '12k', 'about 40', '1 200']) {
    expect([typed, typedMoney(typed)]).toEqual([typed, null]);
    expect([typed, tripMoney(typed)]).toEqual([typed, null]);
  }
});

test('a receipt total or an amount taken off that is not clear shares nothing and says how to type it', () => {
  const plan = { list: [{ id: 'a', item: 'Ice', low: 4, high: 6 }] };
  const event = { foodGot: { a: true } };
  for (const [total, notForParty] of [['12,50', 0], ['40', '2,50']]) {
    const r = receiptSplit(event, plan, total, { notForParty });
    expect(r.ids).toEqual([]);
    expect(r.refused).toBe(MONEY_HINT);
  }
  expect(receiptSplit(event, plan, '12.50').patch.foodLocked.a).toBe(12.5);
});

// A NEW comma or character strip is a second reader. The listed ones read text nobody typed into a money box (pasted listings, imported
// files, a typed sentence, calendar text) or read a box that is not money; a count may only fall.
const STRIPS = /replace\(\/(?:,|\[[^\]]*,[^\]]*\]|\[\^0-9[^\]]*\])\/g/g;
const OTHERS = {
  'hostv2/src/LodgingCockpit.jsx': 1, 'hostv2/src/inviteCalendar.js': 2, 'hostv2/src/parity/askKit.jsx': 1,
  'src/lib/askPlan.js': 1, 'src/lib/csvParsers.js': 1, 'src/lib/dietRows.js': 1, 'src/lib/flightResultsText.js': 1,
  'src/lib/lodgingIntel.js': 5, 'src/lib/orchestrator.js': 1, 'src/lib/planCalendar.js': 2, 'src/lib/receiptPhoto.js': 1,
  'src/lib/smartParseEvent.js': 3, 'src/lib/vendorMoney.js': 1, 'src/lib/vendorReplyParse.js': 1,
};
const root = path.join(__dirname, '../../..');
const files = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory()
  ? (e.name === '__tests__' ? [] : files(dir + '/' + e.name)) : /\.jsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [dir + '/' + e.name] : []));

test('no file grows a second money reader', () => {
  const grown = [...files('hostv2/src'), ...files('src/lib')]
    .map((f) => [f, (fs.readFileSync(path.join(root, f), 'utf8').match(STRIPS) || []).length])
    .filter(([f, n]) => n > (OTHERS[f] || 0));
  expect(grown).toEqual([]);
});
