// demo/src/lib/knowledge/humanContext.js
//
// Wave-2n COVERAGE — a structured human / relational axis.
//
// The Coverage re-score named human/relational as the other remaining hard-zero (only the
// ungrounded `emotionalWeight` existed): a seasoned planner weighs guest & family dynamics
// (seating politics, guest-list obligation, VIP handling) and centers the day on the person
// being celebrated. This grounds that as a per-decision axis on the seating / guest-list /
// honoree decisions, cited to etiquette-protocol + seating-dynamics guidance.

export const HUMAN_SOURCES = {
  'gatech-protocol': {
    org: 'Georgia Tech Special Events — Etiquette, Protocol & Customer Service',
    url: 'https://specialevents.gatech.edu/resources/protocol',
    fetched: '2026-07-16',
    claim: 'Protocol centers the honored guest: seat the guest of honor to the host\'s right, the next-ranking guest to the co-host\'s right, and rank outward from there. The event is built around the person being recognized, not the host\'s convenience.',
  },
  'seatplan-dynamics': {
    org: 'Wedding Seating & Guest-List Etiquette (seatplan.io / expert guidance)',
    url: 'https://seatplan.io/blog/wedding-seating-etiquette',
    fetched: '2026-07-16',
    claim: 'When there is family tension, seat conflicting parties at separate tables each with their own support, put a neutral buffer of guests between them, and brief the coordinator. Every invite shapes the day\'s energy — invite for the person being celebrated, not out of obligation, because tension rarely stays contained.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'afar-anniversary-2026': {
    org: 'Afar magazine, Ashlea Halpern — how to plan the perfect anniversary trip (November 10, 2026)',
    url: 'https://www.afar.com/magazine/how-to-plan-the-perfect-anniversary-trip',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Choose "a place or experience that says something true about the two of you" rather than defaulting to a conventional romantic trip; for a milestone, "Going back to the beginning is sometimes the clearest way to see how far you\'ve come"; one couple\'s four-day trip was "long enough to disappear together"; "A few hours apart can be a shot of adrenaline for a long-term relationship." Editorial profiles of individual couples, not a survey; no lead-time or budget guidance.',
  },
  'aaa-via-romantic-2026': {
    org: 'Triple-A Mountain West Group, Via magazine, Madeleine Burry — how to plan a romantic weekend away (February 2, 2026)',
    url: 'https://mwg.aaa.com/via/travel-tips/how-plan-romantic-weekend-away',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Make reservations ahead of time" for must-do activities and restaurants; choose lodging that "fits with the personality of the couple" and avoid large properties crowded with people and kids; leave unscheduled time and do not "start your days too early and end them really late." First published January 2019, last updated February 2026. No budget or cancellation advice.',
  },
  'hallmark-surprise-2023': {
    org: 'Hallmark Ideas & Inspiration (greeting-card company), Tamia Miller — surprise party ideas (June 29, 2023)',
    url: 'https://ideas.hallmark.com/?p=478062',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"Before planning one, make sure that the guest of honor is comfortable being in the spotlight. You can still use the tips here to throw them a great party but just scale back on the surprise elements." If the honoree is likely to notice odd behavior, tell them where you are going ahead of time; "It\'s better for the birthday person to find out about their party beforehand than be upset or stressed about a lie intended to keep the secret." The page gives no lead time.',
  },
  'cntraveler-surprise-2020': {
    org: 'Condé Nast Traveler, Ashlea Halpern — how to plan a surprise vacation (March 2, 2020)',
    url: 'https://www.cntraveler.com/story/how-to-plan-a-surprise-vacation',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Do homework on the person\'s limits (the author rented a car for a partner who could not walk long distances); before a surprise trip the author "contacted his boss to request time off, checked that his passport was up-to-date, and packed his suitcase." "Tightened airport security makes it tough to keep a destination a secret beyond the gate." Personal account in a 2020 magazine article.',
  },
};

const HUMAN_CATEGORIES = [
  {
    category: 'honoree',
    // A call that BELONGS to the person being celebrated — center it on their wishes. Kept
    // specific to honoree-defining decisions (tribute/surprise/honor/vals/court) so it does
    // not swallow a beverage or cost-split call that merely names the honoree in passing.
    pattern: /honoree|guest of honor|\btribute\b|surprise or announced|surprise vs|honor the (retiree|honoree|couple|grad|mom)|whose (day|night)|\bvals\b|the quincea|bride's wishes|celebrate .*(them|the honoree)/i,
    antiPattern: /\bbar\b|\bdrink|beverage|cost ?split|budget|who pays/i,
    factor: 'Whose day it is — center it on them',
    guideline: 'This one belongs to the person being celebrated. Confirm their wishes — and their hard nos — and build the moment around them, not the host\'s preference. Protocol seats the guest of honor beside the host and ranks outward from there.',
    tier: 'relational-guidance',
    sources: ['gatech-protocol', 'seatplan-dynamics'],
  },
  {
    category: 'guest_dynamics',
    // Seating / guest-list decisions carry family-dynamics weight.
    pattern: /\bseating\b|floor ?plan|who sits|guest ?list|invite list|who('s| is) invited|\bcourt\b|court (size|of)|table plan/i,
    // exclude comfort/sightline decisions that merely say "+ seating" (shade, TV screen) —
    // the family-dynamics guideline doesn't fit an outdoor-comfort or viewing call.
    antiPattern: /seatbelt|seasoning|seated dinner\?|\bshade\b|\bscreen\b|sightline|\btv\b|viewing/i,
    factor: 'Guest & family dynamics',
    guideline: 'Read the room: seat conflicting people apart with a neutral buffer and brief whoever runs the floor; and remember every invite shapes the day\'s energy — invite for the celebrated person, not obligation, because tension rarely stays contained.',
    tier: 'relational-guidance',
    sources: ['seatplan-dynamics'],
  },
];

export function detectHumanCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of HUMAN_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

export function resolveHuman(decision) {
  const cat = detectHumanCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'human-relational-resolver',
  };
}

export function isGroundedHuman(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && ctx.tier === 'relational-guidance'
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!HUMAN_SOURCES[s]));
}

export function humanSourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => HUMAN_SOURCES[s]).filter(Boolean);
}

export function effectiveHuman(decision) {
  if (decision && isGroundedHuman(decision.humanContext)) return decision.humanContext;
  return resolveHuman(decision);
}
