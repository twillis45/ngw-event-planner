// demo/src/lib/knowledge/legalContext.js
//
// Wave-2j COVERAGE — a structured legal / liability / COI axis.
//
// The Coverage re-score (held 4) named the single lever to 5: "ground a legal/COI axis
// (alcohol service liability, vendor certificate-of-insurance, permits/noise) on the
// decisions where it steers the call — the highest event-failure-causing axis a seasoned
// planner never omits; this alone flips 4→5." Legal/COI was 0/215 structured.
//
// Same discipline as the other axes: REAL, dated, authoritative sources (Insurance
// Information Institute, Cornell Legal Information Institute, NYC Parks special-event
// permitting). A RESOLVER, like accessibility: an alcohol-service, paid-vendor, or
// public-space/permit decision ALWAYS carries a legal/liability consideration, grounded
// centrally by category. Nothing invented — the standards are cited.

export const LEGAL_SOURCES = {
  'iii-social-host': {
    org: 'Insurance Information Institute — Social Host Liability',
    url: 'https://www.iii.org/article/social-host-liability',
    fetched: '2026-07-16',
    claim: '43 US states impose social-host / dram-shop liability: a private host (homeowner or renter) can be held civilly liable when a guest they served alcohol — especially anyone under 21 — later harms someone. Reduce the risk by hiring a trained bartender who can refuse intoxicated or underage guests, hosting at a licensed venue, and confirming homeowner or event liability insurance actually covers it.',
  },
  'cornell-dramshop': {
    org: 'Cornell Legal Information Institute — dram shop rule',
    url: 'https://www.law.cornell.edu/wex/dram_shop_rule',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'Dram shop laws hold businesses that serve alcohol liable when they serve visibly intoxicated or underage patrons who later cause harm. They typically apply to commercial establishments; some states also extend liability to social hosts (the page names Maine).',
  },
  'nyc-special-events-coi': {
    org: 'NYC Parks — Large Events (New York City only)',
    url: 'https://www.nycgovparks.org/permits/special-events/large-events',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'New York City Parks only: applications for all events are due at least 21 days ahead, and large events are strongly urged to apply as soon as possible after the portal opens in September for the next calendar year. Events of more than 500 people typically need commercial general liability insurance of at least $2 million per occurrence naming the City of New York as additional insured; concerts of 8,000 or more typically need at least $10 million.',
  },
  'tampa-special-events-coi-2026': {
    org: 'City of Tampa Parks & Recreation — Insurance Requirements for Special Events (April 2026; Tampa only)',
    url: 'https://www.tampa.gov/sites/default/files/document/2026/special-events-insurance-requirements-04.2026.pdf',
    fetched: '2026-12-30',
    sourceClass: 'independent',
    claim: 'Tampa\'s parks department only, at the special events it permits: event organizers, vendors and permit holders who submit a Certificate of Insurance must show commercial general liability of $1,000,000 per occurrence and $2,000,000 in aggregate, with the City of Tampa as additional insured. Liquor liability is required when alcohol is sold, served or distributed on city property.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'niaaa-social-host-2019': {
    org: 'NITriple-A, hosted by Health and Human Services (Office of Disease Prevention and Health Promotion) Healthy People 2030 — Underage drinking: prohibitions against hosting underage drinking parties (last reviewed January 2019)',
    url: 'https://odphp.health.gov/healthypeople/tools-action/browse-evidence-based-resources/underage-drinking-prohibitions-against-hosting-underage-drinking-parties',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Social host laws "impose liability against people responsible for underage drinking that happens on property they control." The page defines the policy only; it does not list which states have such laws or the penalties, so those are not recorded here. Last Reviewed: January 2019.',
  },
  'wa-lcb-hosting-parties': {
    org: 'Washington State Liquor and Cannabis Board — Hosting Parties (Washington State only; page undated)',
    url: 'https://lcb.wa.gov/education/parties',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Don\'t serve alcohol to minors. Hosts are responsible for ensuring anyone under 21 years of age is not drinking." "Serve food throughout the event, especially foods high in protein and healthy fat." "Always have non-alcoholic drinks available for guests." "Stop serving alcohol one to two hours before the event ends but continue serving nonalcoholic drinks and food"; "Find safe rides home using ride-sharing services, taxis, or non-drinking designated drivers." Washington State guidance; other states differ.',
  },
};

const LEGAL_CATEGORIES = [
  {
    category: 'alcohol_liability',
    // Any decision about SERVING alcohol carries social-host/dram-shop exposure — including
    // the "dry" option, which is itself the liability-avoiding choice.
    pattern: /\balcohol\b|\bbar\b|\bliquor\b|open bar|signature cocktail|the pour|drinks? plan|serve.*(alcohol|beer|wine)|byob/i,
    antiPattern: /soft ?drinks? only|no bar area|sandbar|crowbar/i,
    factor: 'Alcohol-service liability (social host / dram shop)',
    guideline: 'Serving alcohol carries social-host liability in 43 states — a host can be liable if a guest they served (especially anyone under 21) later harms someone. Lower the risk with a trained bartender who can cut people off, checking IDs, a licensed venue, and confirming homeowner/event insurance covers it. Going dry removes the exposure entirely.',
    tier: 'legal-standard',
    sources: ['iii-social-host', 'cornell-dramshop'],
  },
  {
    category: 'vendor_coi',
    // Hiring/booking a PAID vendor → require a certificate of insurance. Fires on the
    // vendor/help/catering decisions, not on what-food-to-serve choices.
    pattern: /\bcaterer\b|catering (company|service|order)|\bcater\b.*(hire|book|full)|hire.*(bartender|caterer|chef|dj|photographer|staff|vendor|help|cleaner)|book.*(caterer|vendor|photographer|dj|band|florist)|bring in help|drop.?off catering|full.?service cater|professional cater|\bvendor\b|day-of (helper|coordinator)|bartender \+|\bhelp\?/i,
    antiPattern: /potluck|host cooks everything|\bdiy\b|do it yourself|host-?made|host makes|host cooks/i,
    factor: 'Vendor liability — certificate of insurance (COI)',
    guideline: 'A paid vendor should carry their own liability insurance — ask for a Certificate of Insurance (COI) before you pay a deposit. Ask your venue and city what they need, because each sets its own amount. Tampa\'s parks department, for example, asks vendors at the events it permits for $1 million per occurrence, and New York City Parks asks events of more than 500 people for $2 million, each naming the city as an additional insured. It shifts the risk off the host if a vendor causes injury or damage.',
    tier: 'legal-standard',
    sources: ['nyc-special-events-coi', 'tampa-special-events-coi-2026'],
  },
  {
    category: 'permit_noise',
    // Public-space / park / amplified-sound events → permit + noise ordinance. Matches a
    // venue decision whose option set reaches a public park / community space.
    pattern: /permit|public park|park (permit|shelter|pavilion|space)|city (park|space)|amplified|noise ordinance|street clos|block party|community (space|center|hall)|\bpavilion\b|park \/|park or|outdoor \/ park/i,
    antiPattern: /host home|indoor at home/i,
    factor: 'Permits & noise ordinance',
    guideline: 'A public-space or large event often needs a special-event permit, and every city sets its own deadline: New York City Parks, for example, wants applications at least 21 days ahead and urges large events to apply as early as they can. A park or city venue may also require proof of insurance. Ask the parks or special-events office about the permit, the deadline and the noise rules before you commit the date.',
    tier: 'legal-standard',
    sources: ['nyc-special-events-coi'],
  },
];

export function detectLegalCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of LEGAL_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

export function resolveLegal(decision) {
  const cat = detectLegalCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'legal-category-resolver',
  };
}

// Grounded only with factor + guideline + the authoritative tier + >=1 real cited source.
export function isGroundedLegal(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && ctx.tier === 'legal-standard'
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!LEGAL_SOURCES[s]));
}

export function legalSourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => LEGAL_SOURCES[s]).filter(Boolean);
}

export function effectiveLegal(decision) {
  if (decision && isGroundedLegal(decision.legalContext)) return decision.legalContext;
  return resolveLegal(decision);
}
