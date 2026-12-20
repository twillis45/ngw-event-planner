// NYE-25 WP-1 (root J): ONE vendor-category matcher.
// "Rideshare / car service staging" normalized to rentals on the alias word "staging", and a second matcher
// (vendorQuestions.categoryKey) did the same by substring, so a car service was handed the rentals paperwork
// (delivery window, pickup window, final inventory list) and the staging question set (subfloor, install).
// These tests pin the answer and keep the two readers from drifting apart again.
import fs from 'fs';
import path from 'path';
import { normalizeCategory, getVendorPlaybook } from '../vendorAccountability/playbooks';
import { getVendorCategoryKey, getVendorRequiredQuestions } from '../vendorQuestions';
import { vendorFitsRole } from '../vendorPlan';
import { ALL_PLAYBOOKS } from '../playbooks';

const RIDE = 'Rideshare / car service staging';

// Each question-set key belongs to exactly one promise family. A pin, not a matcher: it is only read to
// compare the two readers' answers.
const FAMILY_OF_QUESTION_KEY = {
  caterer: 'catering', cart: 'catering', foodtruck: 'catering',
  bar: 'bar_beverage', photographer: 'photo_video', content: 'photo_video',
  florist: 'florist_decor', entertainment: 'dj_entertainment', venue: 'venue',
  rentals: 'rentals', staging: 'rentals', restroom: 'rentals', power: 'rentals', draping: 'rentals', photoBooth: 'rentals',
  transportation: 'transportation', hairMakeup: 'hair_makeup', av: 'av_production', security: 'security',
  staffing: 'staffing', coordinator: 'staffing', childcare: 'staffing', officiant: 'officiant',
  cake: 'other', stationery: 'other', sendoff: 'other', livepainter: 'other', concierge: 'other', animals: 'other',
};

describe('a ride service is transportation, not rentals', () => {
  test.each([
    RIDE, 'Rideshare', 'Car service', 'Ride service', 'Rideshare or taxi', 'Demo Rideshare',
  ])('%s normalizes to transportation', (c) => {
    expect(normalizeCategory(c)).toBe('transportation');
  });

  test('the ride service is not handed the rentals paperwork', () => {
    const keys = getVendorPlaybook(RIDE).commonPromises.map((p) => p.key);
    expect(keys).toEqual(expect.arrayContaining(['pickup_schedule', 'driver_contact']));
    for (const k of ['delivery_window', 'inventory_list', 'damage_policy', 'setup_responsibility']) {
      expect(keys).not.toContain(k);
    }
  });

  test('the ride service is not asked the staging or rentals questions', () => {
    expect(getVendorCategoryKey({ category: RIDE })).toBe('transportation');
    const qs = getVendorRequiredQuestions({ category: RIDE }, {}).map((q) => q.key);
    for (const k of ['subfloor', 'install', 'size', 'delivery']) expect(qs).not.toContain(k);
  });

  test('real staging still reads as staging', () => {
    for (const c of ['Staging', 'Dance floor / staging', 'Stage', 'Dance floor']) {
      expect(normalizeCategory(c)).toBe('rentals');
    }
    expect(getVendorCategoryKey({ category: 'Dance floor / staging' })).toBe('staging');
    expect(getVendorCategoryKey({ category: 'Staging' })).toBe('staging');
  });

  test('roles that are not a vendor trade stay unmatched', () => {
    for (const c of ['Morning-after cleaning', 'Private room']) {
      expect(normalizeCategory(c)).toBe('other');
      expect(getVendorCategoryKey({ category: c })).toBeNull();
    }
    expect(normalizeCategory('Venue')).toBe('venue');
  });
});

describe('what the host called it decides it', () => {
  test.each([
    ['Catering / F&B (via venue BEOs — breaks, lunches, reception)', 'catering', 'caterer'],
    ['Caterer (usually the venue’s exclusive)', 'catering', 'caterer'],
    ['AV / production (stage, screens, audio, lighting, show-calling)', 'av_production', 'av'],
    ['Decorator / staging / scenic + signage production', 'florist_decor', 'florist'],
    ['DJ or PA rental', 'dj_entertainment', 'entertainment'],
    ['Portable restroom rental', 'rentals', 'restroom'],
    ['Photo booth', 'rentals', 'photoBooth'],
    ['Tables & Chairs', 'rentals', 'rentals'],
    ['Barn venue', 'venue', 'venue'],
  ])('%s -> %s / %s', (c, family, questions) => {
    expect(normalizeCategory(c)).toBe(family);
    expect(getVendorCategoryKey({ category: c })).toBe(questions);
  });
});

describe('a role is only filled by a vendor of its own trade', () => {
  test('the ride service does not fill the food drop, the venue, or the cleaning role', () => {
    for (const role of ['Late-night food drop (the midnight wave, outsourced)', 'Venue', 'Morning-after cleaning']) {
      expect(vendorFitsRole(RIDE, role)).toBe(false);
    }
  });
  test('a car service fills the ride role however the host worded it', () => {
    expect(vendorFitsRole('Car service', RIDE)).toBe(true);
    expect(vendorFitsRole('Rideshare', RIDE)).toBe(true);
  });
});

describe('one matcher', () => {
  const rosterCategories = [...new Set(
    ALL_PLAYBOOKS.flatMap((pb) => (Array.isArray(pb.vendors) ? pb.vendors : []).map((v) => v && v.category).filter(Boolean)),
  )];

  test('the roster sample is real', () => {
    expect(rosterCategories.length).toBeGreaterThan(50);
    expect(rosterCategories).toContain(RIDE);
  });

  test('every authored vendor role gets a question set from the same family the promises come from', () => {
    const split = [];
    for (const c of rosterCategories) {
      const qk = getVendorCategoryKey({ category: c });
      if (!qk) continue;
      if (FAMILY_OF_QUESTION_KEY[qk] !== normalizeCategory(c)) split.push(`${c} -> promises:${normalizeCategory(c)} questions:${qk}`);
    }
    expect(split).toEqual([]);
  });

  test('vendorQuestions keeps no alias table of its own', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'vendorQuestions.js'), 'utf8');
    expect(src).not.toMatch(/CATEGORY_MAP/);
    expect(src).not.toMatch(/\.includes\(k\)/);
  });
});

// Plurals and derived forms. The whole-word matcher (WP-1) only knew singular aliases, so a host typing
// "Photographers" silently lost the photographer questions and promises (it resolved to other/generic).
describe('plural and derived forms read as their trade', () => {
  test.each([
    ['Photographers', 'photo_video', 'photographer'],
    ['Florists', 'florist_decor', 'florist'],
    ['DJs', 'dj_entertainment', 'entertainment'],
    ['Bartenders', 'bar_beverage', 'bar'],
    ['Musicians', 'dj_entertainment', 'entertainment'],
    ['Officiants', 'officiant', 'officiant'],
    ['Videographers', 'photo_video', 'photographer'],
    ['Cakes', 'other', 'cake'],
    ['Hairstylist', 'hair_makeup', 'hairMakeup'],
    ['Hairstylists', 'hair_makeup', 'hairMakeup'],
    ['Makeup artists', 'hair_makeup', 'hairMakeup'],
    ['Caterers', 'catering', 'caterer'],
    ['Rentals', 'rentals', 'rentals'],
    ['Limos', 'transportation', 'transportation'],
    ['Shuttles', 'transportation', 'transportation'],
    ['Bands', 'dj_entertainment', 'entertainment'],
  ])('%s', (input, family, questions) => {
    expect(normalizeCategory(input)).toBe(family);
    expect(getVendorCategoryKey({ category: input })).toBe(questions);
    expect(getVendorRequiredQuestions({ category: input }, {}).length)
      .toBeGreaterThan(getVendorRequiredQuestions({ category: 'Other' }, {}).length - 1);
  });

  test('a plural gets the same promises as its singular', () => {
    const keys = (c) => getVendorPlaybook(c).commonPromises.map((p) => p.key);
    expect(keys('Photographers')).toEqual(keys('Photographer'));
    expect(keys('Photographers').length).toBeGreaterThan(keys('Other').length - 1);
  });

  test('the ride-service fix still holds with plurals in play', () => {
    expect(normalizeCategory('Rideshares / car services staging')).toBe('transportation');
  });

  test('deriving a plural cannot create a false hit', () => {
    for (const c of ['Glass', 'Glassware', 'Bass lessons', 'Powerlifting', 'Bus', 'Class', 'Stagecoach']) {
      expect(normalizeCategory(c)).toBe('other');
      expect(getVendorCategoryKey({ category: c })).toBeNull();
    }
    // "stage" and "staging" are separate aliases; a derived form must not blur them.
    expect(getVendorCategoryKey({ category: 'Stages' })).toBe('staging');
    expect(getVendorCategoryKey({ category: 'Staging' })).toBe('staging');
  });
});
