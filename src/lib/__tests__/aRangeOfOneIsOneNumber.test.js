// ─── A RANGE OF ONE IS ONE NUMBER (owner, iPad, 12/6/2026) ──────────────────
// The Food page's headline read "$385–$385": with every item bought, the low
// and high ends met, and the hero joined them by hand. Every money range now
// goes through formatMoneyRange, which prints one number when the ends match,
// and no host-shell file joins two money figures with an en dash by hand.
import fs from 'fs';
import path from 'path';
import { formatMoneyRange } from '../currency';

test('ends that match print one number', () => {
  expect(formatMoneyRange(385, 385)).toBe('$385');
});

test('ends that round to the same dollar print one number', () => {
  expect(formatMoneyRange(384.6, 385.4)).toBe('$385');
});

test('a real range keeps both ends, in whole dollars', () => {
  expect(formatMoneyRange(146.2, 335.8)).toBe('$146–$336');
});

// A date range ("Sat–Sun") is not money, so only fmt()/usd() joins are caught.
const HAND_JOIN = /\b(?:fmt|usd)\([^()]*(?:\([^()]*\))?[^()]*\)\s*\+\s*'–'\s*\+/;
test.each(['hostv2/src/HostShellV2.jsx', 'hostv2/src/PartsKitV2.jsx'])('%s joins no money range by hand', (file) => {
  const src = fs.readFileSync(path.join(__dirname, '../../..', file), 'utf8');
  const hits = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => HAND_JOIN.test(l));
  expect(hits.map(([n, l]) => n + ': ' + l.trim().slice(0, 120))).toEqual([]);
});
