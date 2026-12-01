// A BOOKED VENDOR'S MONEY ROW READS ITS OWN CATEGORY, NEVER AN INTERNAL KEY.
// Live check of #386, 12/1/2026: Your money listed "Dj_entertainment" for the
// sample plan's DJ (category "DJ", no budget line, no estimate). The group is
// keyed by the playbook key so "DJ" and "Music / DJ" still share one row; the
// words a host reads are the vendor's own.
import { moneyCategories } from '../vendorMoney';

const dj = { id: 'v-dj', name: 'Sable & Sound', category: 'DJ', status: 'Contracted', cost: 900 };

test('a DJ with no budget line reads "DJ"', () => {
  const rows = moneyCategories({ vendors: [dj], budget: [] });
  expect(rows.map((r) => r.label)).toEqual(['DJ']);
});

test('no row label is a snake_case key', () => {
  const ev = { budget: [], vendors: [dj,
    { id: 'v-ph', name: 'Lens Co', category: 'Photography', status: 'Contracted', cost: 1200 },
    { id: 'v-fl', name: 'Bloom', category: 'Florals', status: 'Contracted', cost: 400 }] };
  for (const r of moneyCategories(ev)) expect(r.label).not.toMatch(/_/);
});

test('an estimate in the group still names it (unchanged)', () => {
  const ev = { budget: [], vendors: [{ id: 'c', name: 'Fired Up', category: 'Catering', status: 'Contracted', cost: 3000 }] };
  const rows = moneyCategories(ev, [{ label: 'Catering', expected: 3300, spent: 0 }]);
  expect(rows.map((r) => r.label)).toEqual(['Catering']);
});
