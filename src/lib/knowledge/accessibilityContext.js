// demo/src/lib/knowledge/accessibilityContext.js
//
// Wave-2h COVERAGE — a structured accessibility axis.
//
// The Coverage re-score (held at 4) found the cultural axis genuinely off 0 but the
// dimension still min-governed by the OTHER hard zeros: accessibility, legal/COI, and
// venue-constraint all 0/215 as structured decision fields. Its #1 lever: "add a
// structured, grounded accessibility axis (mobility/ADA/sensory) to the ~15-20 decisions
// where it steers the choice (venue, seating, transport) — the hard-compliance zero most
// likely to cause a real event failure."
//
// Same discipline as culturalContext.js: REAL, dated, attributed sources (ADA National
// Network, Meeting Professionals International, inclusive-event guidance), a rigorous
// isGroundedAccessibility predicate, no invented standards. A decision that touches how a
// guest with a mobility, sensory, hearing/vision, or age-related need reaches and takes
// part in the event carries an `accessibilityContext` grounding the consideration.

export const ACCESSIBILITY_SOURCES = {
  'ada-events': {
    org: 'ADA National Network — A Planning Guide for Making Temporary Events Accessible',
    url: 'https://adata.org/guide/planning-guide-making-temporary-events-accessible-people-disabilities',
    fetched: '2026-07-16',
    claim: 'Under the ADA, an event must offer a step-free accessible route (aisles/paths ≥36" wide) from accessible parking (≥1 per 25 spaces, at least one van-accessible) through the entrance to seating and accessible restrooms; evaluate the whole facility — including bathrooms and parking — before finalizing, and communicate the accessibility offered to guests in advance.',
  },
  'mpi-ada-mobility': {
    org: 'Meeting Professionals International — ADA Mobility Guide for Event Planners',
    url: 'https://www.mpi.org/docs/default-source/pdf/certificate-programs/ada-mobility-guide-article-for-mpi.pdf',
    fetched: '2026-07-16',
    claim: 'A single wheelchair seating space is 36"×48"; aisles must stay ≥36" clear for a wheelchair or scooter; planners should visit the venue and verify the full path of travel can be used with minimal assistance.',
  },
  'inclusive-seating': {
    org: 'Inclusive & Accessible Event Seating — A Planner\'s Guide (Seatchart)',
    url: 'https://seatchart.app/inclusive-seating',
    fetched: '2026-07-16',
    claim: 'Inclusive seating gives every guest a clear step-free path to their seat, restroom, and event areas; offers seating variety (with/without armrests, higher weight capacity) for older and larger guests; and provides a calmer, lower-volume zone away from speakers for sensory comfort.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'imprint-older-bday-2026': {
    org: 'Imprint.com blog (custom printing company), Calvin Umeozor — 10 Unique Considerations and Ideas for an Older Person\'s Birthday Celebration (June 2, 2023; page also shows July 2, 2026)',
    url: 'https://imprint.com/blog/2023/06/02/10-unique-considerations-and-ideas-for-an-older-persons-birthday-celebration/',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"An afternoon or early evening slot is often better" than a late-night bash. Check that the venue has level or ramp access, adequate parking, accessible restrooms, wide doorways and aisles, good lighting and quiet areas, by checking its website or calling it; use signs for food, restrooms and accessibility areas; offer vegan, vegetarian, gluten-free, dairy-free and sugar-free options and consider allergies; assign a dedicated person or small team to capture photos and video so the honoree can enjoy the party; involve the honoree in planning "from the theme and venue to the guest list and menu" and ask about comfort levels and mobility. The page does not address surprise versus told, or how long the party should run.',
  },
  'bfhd-hearing-2024': {
    org: 'Benton-Franklin Health District (Washington) — Gatherings: living with hearing loss (posted 12/12/2024)',
    url: 'https://bfhd.wa.gov/news/what_s_new/gatherings___living_with_hearing_loss',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Hosting guests with hearing loss: "Placing a guest with their back to the wall and away from noisier areas can be helpful"; "Choose a location with a clear line of sight to the other guests"; "Keep the volume for background music low or only play music intermittently"; "Provide a quieter room"; "Provide enough lighting so that guests can clearly see the person they are speaking with." Written about hearing loss at gatherings in general, not about birthdays.',
  },
  'tsa-cares-passenger-support': {
    org: 'Transportation Security Administration — Cares passenger support (page undated)',
    url: 'https://www.tsa.gov/travel/tsa-cares/passenger-support',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'A passenger can request a Transportation Security Administration Passenger Support Specialist for screening help by contacting Transportation Security Administration Cares "at least 72-hours prior to your departure" at (855) 787-2227 or by form. "Airport wheelchair service is provided by your airline. [Transportation Security Administration] does not provide this service." Requesting support does not exempt a traveler from screening, and the program does not provide expedited screening.',
  },
  'dot-wheelchair-assistance': {
    org: 'U.S. Department of Transportation — Wheelchair and Guided Assistance (Last updated September 25, 2025)',
    url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/wheelchair-and-guided-assistance',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Airlines must provide assistance from the terminal entrance to the seat and from the arriving seat to the baggage claim or vehicle pick-up, and "the passenger must self-identify to airline staff at the airport as the person with a disability needing this service." Tips: make reservations as early as possible and tell the airline what type of assistance is needed; request an airport wheelchair when you make the reservation; "If you travel with a battery-powered wheelchair, you must arrive at the airport 1 hour prior to the normal check-in time"; confirm needs with all airlines in the journey. An airline must not leave a passenger who is not independently mobile unattended for more than 30 minutes. Last updated September 25, 2025.',
  },
  'cr-cruise-accessibility-2026': {
    org: 'Consumer Reports — How to book the best cheapish cruise (April 16, 2026), accessibility section',
    url: 'https://www.consumerreports.org/money/cruises/how-to-book-the-best-cheapish-cruise-a8242053123/',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Cruise ships sailing to or from U.S. ports generally must comply with the Americans with Disabilities Act, including providing wheelchair-accessible cabins and pool lifts." "But only about 3 percent of cabins are ADA-compliant, says Laurel Van Horn, research director at the Open Doors Organization." Many shore excursions are not accessible to everyone, and accessible cabins and accessible shore excursions fill quickly (the page makes the same point for both).',
  },
};

// Category → grounded accessibility guidance. A venue/space/seating decision ALWAYS has an
// accessibility dimension (can a guest with a mobility, sensory, or age-related need reach
// and take part?), so — like the timing resolver — the axis is resolved centrally by the
// decision's category rather than hand-authored 15 times. `pattern` matches id+label;
// `antiPattern` vetoes a false match. Order matters; first confident match wins.
const ACCESSIBILITY_CATEGORIES = [
  {
    // Seating is checked FIRST so a seating/floor-plan decision gets seating guidance even
    // when its label also mentions "place" (place cards/setting).
    category: 'seating',
    // Require genuine seating/floor-plan intent, not a bare "seat" token (which caught
    // "seated dinner" on a food-FORMAT decision). "shade + seating" legitimately matches.
    pattern: /\bseating\b|floor ?plan|who sits|place setting|table plan/i,
    factor: 'Inclusive seating — step-free path, seat variety, sensory comfort',
    guideline: 'Leave a clear step-free path to every seat and the restroom; offer seat variety (with and without armrests, higher weight capacity) for older and larger guests; and keep a calmer, lower-volume zone away from the speakers for sensory comfort.',
    tier: 'established-guidance',
    sources: ['inclusive-seating'],
  },
  {
    category: 'venue',
    // A guest-facing VENUE/space choice. Deliberately excludes cooking-placement calls
    // ("where to roast", "where the fryer sits") — those are smoke/fire-safety, not guest
    // access — via the antiPattern, and drops the bare "indoor or outdoor" token that caught
    // a coffee-roast decision.
    pattern: /\bvenue\b|\bplace\b|\blocation\b|reception (hall|site)|banquet hall|event space|where .*(hold|held)|at home or a venue|host home/i,
    antiPattern: /buy|order|steam|which crab|where to buy|roast|\bcook\b|cooklocation|fryer|\bgrill\b|smoke|bean|prep/i,
    factor: 'Physical access — mobility, parking, restrooms',
    guideline: 'Pick a space with a step-free accessible route from parking (ADA: ≥1 accessible space per 25, van-accessible) through the entrance to seating and an accessible restroom; walk the whole path — bathrooms included — before you commit, and tell guests what access is offered so those with mobility needs can plan.',
    tier: 'ada-standard',
    sources: ['ada-events', 'mpi-ada-mobility'],
  },
];

export function detectAccessibilityCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of ACCESSIBILITY_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

// resolveAccessibility(decision) → a grounded accessibilityContext for a venue/seating
// decision, else null. An authored `decision.accessibilityContext` always wins (callers
// check it first via effectiveAccessibility).
export function resolveAccessibility(decision) {
  const cat = detectAccessibilityCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'accessibility-category-resolver',
  };
}

// A grounded accessibilityContext names the factor (which need it touches) + the guideline
// (how it steers the decision) + an authoritative tier + >=1 real cited source id.
export function isGroundedAccessibility(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && (ctx.tier === 'ada-standard' || ctx.tier === 'established-guidance')
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!ACCESSIBILITY_SOURCES[s]));
}

export function accessibilitySourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => ACCESSIBILITY_SOURCES[s]).filter(Boolean);
}

// The effective accessibility context for a decision: an authored one if grounded, else
// the resolver's, else null (a decision with no venue/seating dimension).
export function effectiveAccessibility(decision) {
  if (decision && isGroundedAccessibility(decision.accessibilityContext)) return decision.accessibilityContext;
  return resolveAccessibility(decision);
}
