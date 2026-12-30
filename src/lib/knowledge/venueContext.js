// demo/src/lib/knowledge/venueContext.js
//
// Wave-2l COVERAGE — a structured venue-constraint axis.
//
// The Coverage re-score (5, soft) named the 5→6 lever: "ground a distinct venue-constraint
// axis (capacity/fit vs headcount, indoor-outdoor exposure, parking/kitchen/power/load-in)
// as a structured field — the true remaining hard-zero." This is DISTINCT from the
// accessibility axis (which grounds the ADA physical-access slice on the same venue rows):
// venue-constraint is about whether the SPACE physically fits and powers the event.
//
// Same discipline: REAL, dated sources (Social Tables event-capacity guide; United Rentals
// event-power guide), a RESOLVER by category, a rigorous predicate, nothing invented.

export const VENUE_SOURCES = {
  'socialtables-capacity': {
    org: 'Social Tables — Event Capacity & Space Planning',
    url: 'https://www.socialtables.com/blog/event-planning/capacity-party-space-calculator/',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'Square feet of usable space per guest: about 6 standing, 8 for a mix of standing and seated, 9 to 10 for dinner at rectangular tables, 11 to 12 at round tables, and 6 to 8 theater-style. A dance floor, bar, DJ and head table need their own space on top. Leave out floor you can’t use, such as behind the bar, and keep a 10 to 20 percent buffer.',
  },
  'unitedrentals-power': {
    org: 'United Rentals — Planning Generators for Events',
    url: 'https://www.unitedrentals.com/project-uptime/equipment/planning-generators-events-united-rentals-guide',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'Add up the wattage of everything that needs power (sound, lights, refrigerators, cooling or heating) and add a safety margin of at least 20% for startup current. The page gives no typical size for a party or wedding and no safety distance.',
  },
  'cpsc-generator-co': {
    org: 'U.S. Consumer Product Safety Commission — What to Know About Generators and Carbon Monoxide (publication 468, March 2022)',
    url: 'https://www.cpsc.gov/s3fs-public/468_WhattoKnowGenerators_2022_v5.pdf',
    fetched: '2026-12-30',
    sourceClass: 'independent',
    claim: 'Run a portable generator outside only, at least 20 feet from the house, with the exhaust pointed away from the home and other buildings. Never use one inside a home, garage, basement, crawlspace or shed or on a porch, even with doors and windows open, or near doors, windows or vents. The exhaust contains carbon monoxide, which you cannot see or smell and which can kill in minutes.',
  },
};

const VENUE_CATEGORIES = [
  {
    category: 'power',
    // Outdoor / tent / amplified-power decisions — check the electrical load first (order
    // before capacity so a "tent + power" venue call gets the power guidance).
    pattern: /\bgenerator\b|\bpower\b|electrical|\boutlets?\b|\btent\b|pop-?up canop|amplified (sound|music|power)|outdoor.*(sound|power|dj)/i,
    antiPattern: /powdered|empower|horsepower/i,
    factor: 'Power & electrical load (outdoor / tent)',
    guideline: 'Total the wattage of everything that plugs in (lights, sound/DJ, warmers, fridges) and add a 20% margin. The U.S. Consumer Product Safety Commission says to run a generator outside only, at least 20 feet from the house, away from windows, doors and vents, with the exhaust pointed away from buildings. Our own advice: keep it that far from a tent with guests, too. Never run one indoors, in a garage or on a porch: carbon monoxide has no smell and can kill in minutes.',
    tier: 'planning-standard',
    sources: ['unitedrentals-power', 'cpsc-generator-co'],
  },
  {
    category: 'capacity',
    // A venue/space choice — does the room physically fit the headcount? Excludes
    // cooking-placement calls (roast/fryer) via the antiPattern.
    pattern: /\bvenue\b|\bplace\b|\blocation\b|reception (hall|site)|banquet hall|event space|\bhall\b|at home or a venue|host home|indoor or outdoor|which room|backyard or/i,
    antiPattern: /buy|steam|which crab|where to buy|roast|\bcook\b|cooklocation|fryer|\bgrill\b|smoke|\bbean\b/i,
    factor: 'Capacity & fit (guest count vs the room)',
    guideline: 'Check the space physically fits: plan about 6 sq ft per guest standing, 9 to 10 seated at long tables and 11 to 12 at round ones, counting only floor you can use, with extra for a dance floor, bar or DJ. Keep a 10–20% buffer under the rated/fire-code capacity — confirm the venue\'s number covers your real headcount before you book.',
    tier: 'planning-standard',
    sources: ['socialtables-capacity'],
  },
];

export function detectVenueCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of VENUE_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

export function resolveVenue(decision) {
  const cat = detectVenueCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'venue-constraint-resolver',
  };
}

export function isGroundedVenue(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && ctx.tier === 'planning-standard'
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!VENUE_SOURCES[s]));
}

export function venueSourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => VENUE_SOURCES[s]).filter(Boolean);
}

export function effectiveVenue(decision) {
  if (decision && isGroundedVenue(decision.venueContext)) return decision.venueContext;
  return resolveVenue(decision);
}
