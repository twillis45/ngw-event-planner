// Batch 2 item 31. A sample retirement party filed "ClearTone AV Rentals" as Catering, so it was asked for a final menu
// and a tasting; two bakeries and a beverage company were filed the same way. And two checklist labels carried "(s)".
import { SAMPLE_EVENTS_EXTRA } from '../../data/sampleEventsExtra';
import { SAMPLE_EVENTS_DMV } from '../../data/sampleEventsDMV';
import { PLAYBOOKS } from '../vendorAccountability/playbooks';
import { normalizeCategory } from '../vendorAccountability/categoryMatch';

const vendors = [...SAMPLE_EVENTS_EXTRA, ...SAMPLE_EVENTS_DMV].flatMap((e) => e.vendors || []);
const labels = Object.values(PLAYBOOKS).flatMap((p) => (p.commonPromises || []).map((c) => c.label));
const promises = (v) => (PLAYBOOKS[normalizeCategory(v.category)] || { commonPromises: [] }).commonPromises.map((c) => c.key);
// What the vendor's own name says it does.
const BY_NAME = [[/\bAV\b|stage|broadcast|live production/i, 'av_production'], [/bakery/i, 'other'], [/beverage/i, 'bar_beverage']];

test('no checklist label says "(s)"', () => {
  expect(labels.length).toBeGreaterThan(30);
  expect(labels.filter((l) => l.includes('(s)'))).toEqual([]);
});

test('a sample vendor whose name says AV, bakery or beverages is filed that way and is asked for no tasting', () => {
  const wrong = [];
  let seen = 0;
  for (const v of vendors) {
    const hit = BY_NAME.find(([re]) => re.test(v.name || ''));
    if (!hit) continue;
    seen += 1;
    if (normalizeCategory(v.category) !== hit[1] || promises(v).includes('tastings_complete')) wrong.push(v.name + ' · ' + v.category);
  }
  expect(seen).toBeGreaterThan(8);
  expect(wrong).toEqual([]);
});
