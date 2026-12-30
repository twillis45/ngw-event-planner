// demo/src/lib/knowledge/dietaryContext.js
//
// Wave-2o COVERAGE — a structured dietary / allergy axis.
//
// The Coverage re-score surfaced dietary/allergy as an un-built structural zero the playbooks
// explicitly name in 10+ decision labels ("Allergy / dietary check", "Shellfish allergy
// check", "Collect dietary restrictions + allergies") yet ground nothing — arguably the
// loudest remaining zero, and a safety-critical one. This grounds it, cited to the FDA's
// major-food-allergen standard.

export const DIETARY_SOURCES = {
  'fda-allergens': {
    org: 'U.S. FDA — Food Allergies / FASTER Act (major food allergens)',
    url: 'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies',
    fetched: '2026-07-16',
    lastVerified: '2026-12-30',
    steward: 'unassigned',
    claim: 'U.S. law names NINE major food allergens: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans, and sesame (added January 1, 2023 by the FASTER Act). When the first eight were named in 2004 they accounted for 90 percent of food allergies and serious allergic reactions in the U.S. The page covers labels and industry rules, not hosting.',
  },
  // Registered 11/15/2026 with the Friendsgiving playbook — the shared-table
  // practice the FDA list does not cover (who serves first, labels, utensils).
  // FARE is a nonprofit patient-advocacy organization. Fetched and read verbatim.
  'fare-teal-thanksgiving': {
    org: 'FARE (Food Allergy Research & Education) — Tips and Takeaways for Your Teal Thanksgiving',
    url: 'https://www.foodallergy.org/resources/tips-and-takeaways-your-teal-thanksgiving',
    fetched: '2026-11-15',
    claim: 'For a shared holiday meal: "Consider creating ingredient labels so that everyone can see what\'s in each dish"; "Hang on to packaging, or snap a photo of the ingredients label"; "Let individuals with food allergies serve themselves first to limit the risk of cross-contact"; and a separate container and serving utensil for the person with the allergy.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'eatright-allergy-party-2024': {
    org: 'Academy of Nutrition and Dietetics, Kids Eat Right (Rima Kleiner, registered dietitian) — Easy Ways to Make Your Child\'s Birthday an Allergy Safe Bash (published May 17, 2019; reviewed April 22, 2024)',
    url: 'https://www.eatright.org/health/health-conditions/allergies-and-intolerances/easy-ways-to-make-your-childs-birthday-an-allergysafe-bash',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"If you\'re hosting, ask parents to list all their child\'s food allergies when they RSVP." "Avoid guesswork about allergens by giving out non-food goodies such as small toys, books, trading cards, bubbles or glow sticks." "For drop-off parties, talk to parents of kids with food allergies to ensure they\'ll bring an action plan and medications"; ask how comfortable the child is administering epinephrine and, on the day, where the medication can be found. Keep "safe" foods in a separate, clean area, use separate dish cloths and utensils for safe and unsafe foods, and have all guests wash their hands before and after handling food.',
  },
};

const DIETARY_CATEGORIES = [
  {
    category: 'dietary_allergy',
    // A decision about collecting or accommodating allergies / dietary / religious food needs.
    pattern: /allerg|dietary|diet(ary)? (restriction|need|check|ask)|shellfish|nut ?allergy|gluten|\bkosher\b|\bhalal\b|\bvegan\b|vegetarian|pregnancy-safe|epi.?pen|food safety.*(allerg|diet)/i,
    antiPattern: /dietary supplement/i,
    factor: 'Dietary & allergy safety',
    guideline: 'Collect allergies and dietary/religious needs (kosher, halal, vegan) BEFORE the menu locks — the FDA\'s nine major allergens (milk, egg, fish, shellfish, tree nut, peanut, wheat, soy, sesame) cause most severe reactions. Keep a separate plate for a guest with an allergy physically apart from the allergen through prep and serving, and never call a dish safe from a label alone; when in doubt, ask the guest directly.',
    tier: 'fda-standard',
    sources: ['fda-allergens', 'fare-teal-thanksgiving', 'eatright-allergy-party-2024'],
  },
];

export function detectDietaryCategory(decision) {
  if (!decision) return null;
  const hay = `${decision.id || ''} ${decision.label || ''}`;
  for (const cat of DIETARY_CATEGORIES) {
    if (cat.pattern.test(hay) && !(cat.antiPattern && cat.antiPattern.test(hay))) return cat;
  }
  return null;
}

export function resolveDietary(decision) {
  const cat = detectDietaryCategory(decision);
  if (!cat) return null;
  return {
    factor: cat.factor,
    guideline: cat.guideline,
    category: cat.category,
    tier: cat.tier,
    sources: cat.sources.slice(),
    verificationStatus: 'researched',
    resolvedBy: 'dietary-allergy-resolver',
  };
}

export function isGroundedDietary(ctx) {
  return !!(ctx && typeof ctx === 'object'
    && typeof ctx.factor === 'string' && ctx.factor.trim().length > 0
    && typeof ctx.guideline === 'string' && ctx.guideline.trim().length > 0
    && ctx.tier === 'fda-standard'
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!DIETARY_SOURCES[s]));
}

export function dietarySourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => DIETARY_SOURCES[s]).filter(Boolean);
}

export function effectiveDietary(decision) {
  if (decision && isGroundedDietary(decision.dietaryContext)) return decision.dietaryContext;
  return resolveDietary(decision);
}
