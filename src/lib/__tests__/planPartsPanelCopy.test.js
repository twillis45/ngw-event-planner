// ─── WHAT'S COUNTED, THE PANEL'S WORDS: ONE TABLE (owner 12/17/2026, "combo of A and B") ──────
// The panel's headline, the line under it, the state words, the cue and the footer all come from
// planProgress.js, pure and said once. Six states: some open, one open, late, all set, nothing
// known yet, after the day.
import {
  planPartsProgress, planPartsPanelCopy, PLAN_PANEL_COPY, partStateWord, partCue, PART_GLYPH,
} from '../planProgress';

const NAMES = { datetime: 'Date & time', location: 'Where it happens', venueaddress: 'Venue address', headcount: 'Guests', food: 'Food', vendors: 'Vendors', budget: 'Budget', moment: 'The moment', payments: 'Payments', thankyous: 'Thank-yous', rentals: 'Rentals' };
const nameOf = (id) => NAMES[id] || id;
const mk = (phase, spec) => planPartsProgress({ phase, items: spec.map(([id, handled, extra]) => ({ id, label: id, handled, ...(extra || {}) })) });
const NYE = (open = ['headcount', 'food']) => ['datetime', 'location', 'venueaddress', 'headcount', 'food', 'vendors', 'budget', 'moment'].map((id) => [id, !open.includes(id)]);

describe('the headline reads the one count, in host words', () => {
  test('some open', () => {
    const c = planPartsPanelCopy(mk('pre_event', NYE()), { nameOf });
    expect(c.head).toBe('2 parts still open.');
    expect(c.sub).toBe('The other 6 are set.');
    expect(c.openIds).toEqual(['headcount', 'food']);
    expect(c.setIds).toHaveLength(6);
  });
  test('one open names it', () => {
    const c = planPartsPanelCopy(mk('pre_event', NYE(['food'])), { nameOf });
    expect(c.head).toBe('Just Food is still open.');
    expect(c.sub).toBe('The other 7 are set.');
  });
  test('late: the late part is named, the rest are counted', () => {
    const c = planPartsPanelCopy(mk('pre_event', NYE(['food'])), { nameOf, lateIds: ['food'] });
    expect(c.head).toBe('Food is late.');
    expect(c.sub).toBe('The other 7 are set.');
    const two = planPartsPanelCopy(mk('pre_event', NYE()), { nameOf, lateIds: ['food', 'headcount'] });
    expect(two.head).toBe('2 parts are late.');
  });
  test('all set', () => {
    const c = planPartsPanelCopy(mk('pre_event', NYE([])), { nameOf });
    expect(c.head).toBe('Everything is set.');
    expect(c.sub).toBe('All 8 parts are set. Set means your plan has an answer there.');
    expect(c.openIds).toEqual([]);
  });
  test('nothing known yet', () => {
    const c = planPartsPanelCopy(mk('pre_event', [['datetime', false], ['location', false], ['headcount', false], ['budget', false]]), { nameOf });
    expect(c.head).toBe('Nothing is set yet.');
    expect(c.sub).toBe('4 parts to fill in.');
    expect(planPartsPanelCopy(mk('pre_event', [['datetime', false]]), { nameOf }).sub).toBe('1 part to fill in.');
  });
  test('after the day the ledger’s own word, handled, stays', () => {
    const post = mk('post_event', [['payments', false], ['thankyous', false], ['rentals', true]]);
    const c = planPartsPanelCopy(post, { nameOf });
    expect(c.head).toBe('2 parts still open.');
    expect(c.sub).toBe('The other 1 is handled.');
    expect(c.word).toBe('handled');
    expect(planPartsPanelCopy(mk('post_event', [['payments', true], ['rentals', true]]), { nameOf }).head).toBe('Everything is wrapped up.');
    expect(planPartsPanelCopy(mk('live_event', [['payments', true], ['rentals', false]]), { nameOf }).head).toBe('Rentals is the one thing left.');
  });
  test('no ledger: nothing to say', () => {
    expect(planPartsPanelCopy(null, { nameOf })).toBeNull();
  });
});

describe('state words and cues', () => {
  test('one word per light, spelled out', () => {
    expect(partStateWord('open')).toBe('Open');
    expect(partStateWord('needs')).toBe('Needs you');
    expect(partStateWord('late')).toBe('Late');
    expect(partStateWord('done')).toBe('Set');
    expect(partStateWord('done', 'handled')).toBe('Handled');
  });
  test('the cue is the part’s own fix, without a trailing question mark; never run together', () => {
    expect(partCue('Cook it yourself, order trays, cater it, or potluck?')).toBe('Cook it yourself, order trays, cater it, or potluck');
    expect(partCue('Send thank-yous · 6 left')).toBe('Send thank-yous · 6 left');
    expect(partCue('Cook it yourself, order trays, cater it, or potluck? · 2 open')).toBe('Cook it yourself, order trays, cater it, or potluck');
    expect(partCue(null)).toBe('');
  });
  test('the footer and the labels are said once and carry no developer words', () => {
    expect(PLAN_PANEL_COPY.foot).toBe('Parts are what your plan has to settle. Sections, on Your plan, are the pages you work in, so the two counts differ.');
    const all = JSON.stringify(PLAN_PANEL_COPY);
    expect(all).not.toMatch(/unblock|part by part|\.[A-Z]/);
  });
});

describe('every part has a glyph, from one table', () => {
  test('the ids the ledger uses', () => {
    for (const id of ['datetime', 'date', 'location', 'venueaddress', 'headcount', 'food', 'dietary', 'vendors', 'shopping', 'budget', 'moment', 'rain', 'crabs', 'lodging', 'payments', 'thankyous', 'rentals']) {
      expect(typeof PART_GLYPH[id]).toBe('string');
    }
  });
});
