// TYPED MONEY HAS ONE READER (12/29/2026; the reader itself is jest src/lib/__tests__/oneTypedMoneyReader).
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from 'vitest';

// A NEW comma or character strip is a second reader. The listed ones read text nobody typed into a money box (pasted listings, imported
// files, a typed sentence, calendar text) or read a box that is not money; a count may only fall.
const STRIPS = /replace\(\/(?:,|\[[^\]]*,[^\]]*\]|\[\^0-9[^\]]*\])\/g/g;
const OTHERS = {
  'hostv2/src/LodgingCockpit.jsx': 1, 'hostv2/src/inviteCalendar.js': 2, 'hostv2/src/parity/askKit.jsx': 1,
  'src/lib/askPlan.js': 1, 'src/lib/csvParsers.js': 1, 'src/lib/dietRows.js': 1, 'src/lib/flightResultsText.js': 1,
  'src/lib/lodgingIntel.js': 5, 'src/lib/orchestrator.js': 1, 'src/lib/planCalendar.js': 2, 'src/lib/receiptPhoto.js': 1,
  'src/lib/smartParseEvent.js': 3, 'src/lib/vendorMoney.js': 1, 'src/lib/vendorReplyParse.js': 1,
};
const root = fileURLToPath(new URL('../../', import.meta.url));
const files = (dir) => readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory()
  ? (e.name === '__tests__' ? [] : files(dir + '/' + e.name)) : /\.jsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [dir + '/' + e.name] : []));

test('no file grows a second money reader', () => {
  const grown = [...files('hostv2/src'), ...files('src/lib')]
    .map((f) => [f, (readFileSync(path.join(root, f), 'utf8').match(STRIPS) || []).length])
    .filter(([f, n]) => n > (OTHERS[f] || 0));
  expect(grown).toEqual([]);
});
