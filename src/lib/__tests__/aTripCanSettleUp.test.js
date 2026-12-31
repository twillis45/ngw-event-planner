// W22: a trip lists both "Who pays for what" and "Split the costs"; each opens its own sheet, by tap and by link.
// The tap is driven in hostv2/e2e/friendsSplitTheCosts.spec.mjs.
import { sectionGroups } from '../sectionDirectory';
import { resolveRoute } from '../routeResolver';

const rows = (state) => sectionGroups(state).flatMap((g) => g.rows).filter((r) => ['costshare', 'split'].includes(r.k)).map((r) => r.k);

test('a trip has both doors; a local party has the split only', () => {
  expect(rows({ event: { type: 'Group Trip' }, travel: { relevant: true } })).toEqual(['costshare', 'split']);
  expect(rows({ event: { type: 'Birthday', costSharing: {} } })).toEqual(['costshare', 'split']);
  expect(rows({ event: { type: 'Birthday' } })).toEqual(['split']);
});

test('each link opens its own sheet', () => {
  expect(resolveRoute({ focusField: 'costshare' }).kind).toBe('costshare');
  expect(resolveRoute({ focusField: 'cost-split' }).kind).toBe('split');
});
