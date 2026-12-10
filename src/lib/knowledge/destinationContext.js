// ─── Destination context — grounding the travel decisions ───────────────────
//
// Gap found (2026-07-16): the destination engine had decent coverage (lodging,
// travel mix, transport, childcare, health) but ZERO grounding — not a single
// cited source, and NOT a grounded axis, even though the calls it drives (altitude
// health, the late-night ride home, a room block's attrition risk) are exactly the
// kind of thing a seasoned planner grounds in real references. This closes that:
// a DESTINATION_SOURCES registry + a grounded destinationContext per decision,
// wired into the board like culturalContext / militaryContext, and registered in
// groundingSources.js so the provenance is auditable in the admin.
//
// Only the genuinely GROUNDABLE calls are grounded — dest_travelmix ("how many are
// traveling?") is fact-gathering, not a claim with a source, so it stays honest-unbouned.

export const DESTINATION_SOURCES = {
  'cdc-yellowbook': { title: 'CDC Health Information for International Travel (the Yellow Book)', publisher: 'U.S. Centers for Disease Control and Prevention', tier: 'established-consensus', note: 'The CDC travelers’-health reference — pre-travel health, vaccines, and destination risk.' },
  'cdc-altitude': { title: 'CDC Travelers’ Health — High-Altitude Travel & Altitude Illness', publisher: 'U.S. Centers for Disease Control and Prevention', tier: 'established-consensus', note: 'Altitude illness is predicted by rate of ascent and by heart/lung health, not age — the basis for pacing a high-altitude schedule.' },
  'ahla-roomblock': { title: 'Hotel group room-block practice — courtesy vs. guaranteed block (attrition)', publisher: 'American Hotel & Lodging Association (industry practice)', tier: 'established-consensus', note: 'A courtesy block holds rooms with no host liability; a guaranteed block gets a firmer rate but the host owes an attrition penalty on rooms that don’t fill.' },
  'nhtsa-impaired': { title: 'NHTSA impaired-driving data', publisher: 'U.S. National Highway Traffic Safety Administration (DOT)', tier: 'established-consensus', note: 'Late-night, alcohol-served travel is when impaired-driving risk peaks — why the ride home from a destination venue is the single riskiest logistics gap.' },
  // CVB free group services — three named, directly verified programs (pages
  // fetched 2026-07-26, research dossier d19242e2). The generalization ("every
  // destination city has one, funded by hotel tax") is established practice;
  // specific service claims stay tied to these verified bureaus.
  'cvb-gwinnett': { title: 'Explore Gwinnett — Family Reunion Planning Kit & reunion services', publisher: 'Gwinnett County (GA) Convention & Visitors Bureau', tier: 'cited', note: 'Physical reunion planning kit, quarterly planner workshops, free room-block sourcing across ~100 hotels, welcome bags with a booked block. Verified 2026-07-26.' },
  'cvb-atlanta': { title: 'Atlanta CVB — Reunion Services', publisher: 'Atlanta Convention & Visitors Bureau', tier: 'cited', note: 'Hotel sourcing, Governor/Mayor welcome letters, name badges, genealogy charts, personal planning consultation. Verified 2026-07-26.' },
  'cvb-myrtle-beach': { title: 'Visit Myrtle Beach — Planning Your Family Reunion', publisher: 'Myrtle Beach Area CVB', tier: 'cited', note: 'Dedicated reunion planners who source room blocks and recommend venues; publishes the resort/rental/campground lodging triad. Verified 2026-07-26.' },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'statedept-passport-validity-2026': {
    title: 'After You Get Your New Passport — passport validity for travel',
    publisher: 'U.S. Department of State',
    tier: 'cited',
    note: 'Some destinations require a passport valid at least 6 months beyond the trip; some airlines will not board without it. Page last updated May 11, 2026; read 2026-12-10.',
    url: 'https://travel.state.gov/en/passports/after-you-apply/after-getting-passport.html',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Some destinations require that your passport be valid at least 6 months beyond the dates of your trip. Some airlines will not let you board if this requirement is not met." A passport issued at age 16 or older is valid for 10 years. Check Travel Advisories for the places you plan to visit for valid-passport rules and other requirements. Last Updated May 11, 2026. Disagrees in number with the Europe page (statedept-europe-2025), which gives 3 months for the Schengen Area.',
  },
  'statedept-europe-2025': {
    title: 'U.S. Travelers in Europe — Schengen passport validity, ETA and Entry and Exit System',
    publisher: 'U.S. Department of State',
    tier: 'cited',
    note: 'Schengen: passport valid at least 3 months beyond planned departure; no ETA for U.S. citizens; UK needs an ETA; Etias planned for late 2026. Page last updated November 24, 2025; read 2026-12-10.',
    url: 'https://travel.state.gov/en/international-travel/planning/guidance/europe.html',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Schengen entry: "Your passport must be valid for at least 3 months beyond your planned departure from the EU"; with a valid U.S. passport a tourist can stay up to 90 days in any 180-day period. "U.S. citizen travelers do not need to get an Electronic Travel Authorization" for the Schengen Area or EU, but U.S. citizens visiting the United Kingdom for short trips need a UK Electronic Travel Authorization. As of October 12, 2025 U.S. citizens go through the EU Entry and Exit System (fingerprints and facial image collected at entry). The EU "is developing a travel information and authorization system called Etias. It plans to launch in late 2026." Last Updated November 24, 2025. Disagrees in number with statedept-passport-validity-2026 (6 months for some destinations).',
  },
  'etias-eu-faq': {
    title: 'Etias frequently asked questions — official EU Etias site',
    publisher: 'European Union (travel-europe.europa.eu)',
    tier: 'cited',
    note: 'As read 2026-12-10 Etias was not in operation and no applications were collected; the start date is announced several months ahead. Page undated.',
    url: 'https://travel-europe.europa.eu/etias/faq',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Etias is currently not in operation and no applications for travel authorisations are collected at this point. The European Union will inform about the specific date for the start of Etias several months prior to its launch." Once it starts, a traveler from a visa-exempt country without a valid Etias "will be refused entry at the border"; the authorisation is valid three years or until the passport expires, and allows stays up to 90 days within any 180-day period. Page undated; the not-in-operation statement is as read on 2026-12-10 and can change.',
  },
  'statedept-age65': {
    title: 'Age 65+ Travelers — documents, medical coverage and medications',
    publisher: 'U.S. Department of State',
    tier: 'cited',
    note: 'Travel documents valid 6 months after return; Medicare and Medicaid do not cover care abroad; consult a physician 6 to 8 weeks before the trip. Page last updated August 11, 2025; read 2026-12-10.',
    url: 'https://travel.state.gov/en/international-travel/planning/personal-needs/age-65.html',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Make sure your travel documents are valid at least 6 months after you will return home." "U.S. Medicare (for ages 65+) and Medicaid do not cover medical costs abroad." "Consult with your physician 6 to 8 weeks before your trip to allow time for any required vaccinations." Keep medications in their original, labeled containers; bring a letter from a health care provider describing the condition, allergies and medications; find out ahead of time what accessibility accommodations exist at places you will visit; enroll in the Smart Traveler Enrollment Program and share an itinerary with at least one friend or family member. Last Updated August 11, 2025. The CDC older-adults page (cdc-older-adults) says 4-6 weeks for the provider visit.',
  },
  'tsa-acceptable-id': {
    title: 'Acceptable Identification at the Transportation Security Administration Checkpoint',
    publisher: 'Transportation Security Administration',
    tier: 'cited',
    note: 'Since May 7, 2025 a non-Real ID license is not accepted at the checkpoint; $45 ConfirmID option from February 1, 2026. Page undated; read 2026-12-10.',
    url: 'https://www.tsa.gov/travel/security-screening/identification',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"As of May 7, 2025, state-issued driver\'s licenses and IDs that are not Real ID compliant are no longer accepted as valid forms of identification at airports"; a passenger should travel with an acceptable alternative such as a passport or get a Real ID. "Starting February 1, 2026, if you are unable to provide the required acceptable form of ID at a [Transportation Security Administration] checkpoint, you will have the option to pay a $45 fee to use [the Transportation Security Administration\'s] ConfirmID." "[Transportation Security Administration] currently accepts expired ID up to two years after expiration" for the listed forms of ID. Adults 18 and older must show valid identification at the checkpoint. Page undated.',
  },
  'acog-travel-pregnancy': {
    title: 'Travel During Pregnancy — American College of Obstetricians and Gynecologists patient FAQ',
    publisher: 'American College of Obstetricians and Gynecologists',
    tier: 'cited',
    note: 'Best time to travel is mid-pregnancy (14 to 28 weeks); prenatal check-up 4 to 6 weeks before leaving; most U.S. airlines allow flying until about 36 weeks. Last updated June 2025; read 2026-12-10.',
    url: 'https://www.acog.org/womens-health/faqs/travel-during-pregnancy',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"The best time to travel is mid-pregnancy (14 to 28 weeks)"; after 28 weeks travel may be riskier. "You should have a prenatal check-up 4 to 6 weeks before you leave" and, for a trip outside the United States, visit the ob-gyn at least 4 to 6 weeks before and call the health insurer at least 4 to 6 weeks before to ask whether pregnancy and newborn complications are covered abroad. "Most airlines allow you to fly inside the United States until about 36 weeks of pregnancy." Airlines or cruise operators "may require a note from your ob-gyn indicating your due date" and have their own cutoff dates. Long-distance travel of more than 4 hours carries a small risk of blood clots. Last updated June 2025; last reviewed May 2025.',
  },
  'cdc-pregnant-travelers': {
    title: 'Pregnant Travelers — CDC Travelers\' Health',
    publisher: 'U.S. Centers for Disease Control and Prevention',
    tier: 'cited',
    note: 'Airlines may cut off earlier than 36 weeks; cruises may not allow travel after 24-28 weeks; check coverage for pregnancy and neonatal complications overseas. Page last reviewed June 28, 2022; read 2026-12-10.',
    url: 'https://wwwnc.cdc.gov/travel/page/pregnant-travelers',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Before booking a cruise or air travel check the operator\'s policy for pregnant women: "Some airlines will let you fly until 36 weeks, but others may have an earlier cutoff. Cruises may not allow you to travel after 24-28 weeks of pregnancy, and you may need to have a note" from a health care provider. "Be sure your healthcare policy covers pregnancy and neonatal complications while overseas"; if not, get travel health insurance and consider medical evacuation insurance. Page last reviewed June 28, 2022.',
  },
  'cdc-older-adults': {
    title: 'Older Adult Travelers — CDC Travelers\' Health',
    publisher: 'U.S. Centers for Disease Control and Prevention',
    tier: 'cited',
    note: 'See a provider at least 4-6 weeks before leaving; cruise ships can spread norovirus, influenza and Covid-19. Page last reviewed January 31, 2022; read 2026-12-10.',
    url: 'https://wwwnc.cdc.gov/travel/page/senior-citizens/',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Make an appointment with a health care provider or travel health specialist "at least 4-6 weeks before you leave." "Cruises are popular among older adults. However, cruise ships can create an ideal situation for diseases to spread", including norovirus, influenza and Covid-19. Page last reviewed January 31, 2022. The State Department older-adults page (statedept-age65) says 6 to 8 weeks.',
  },
  'usnews-cruise-vs-ai-2024': {
    title: 'Cruise vs. All-Inclusive Resort: 3 Questions to Ask (Gwen Pratesi)',
    publisher: 'U.S. News & World Report Travel',
    tier: 'cited',
    note: 'Cruises sail from many U.S. ports, most top all-inclusives need an international flight; a cruise suits visiting many places, an all-inclusive suits relaxing in one. Dated July 18, 2024; only the Key Takeaways were read.',
    url: 'https://travel.usnews.com/features/cruise-vs-all-inclusive-resort-which-is-better',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Key takeaways (July 18, 2024; only this section was read): "If you don\'t want to fly, cruises set sail from many ports in the U.S., whereas most top all-inclusives require an international flight to the Caribbean or elsewhere." "To visit numerous places, a cruise may be best. To relax in one place, opt for an all-inclusive resort or a large ship with plenty of amenities." "There are many hidden costs on a cruise that will quickly add up, so an all-inclusive resort or even a luxury cruise with all-inclusive pricing can often be better for budgeting."',
  },
};

// Grounded when it names an element AND cites >=1 source id that resolves here
// (mirrors isGroundedCulture / isGroundedMilitary — an empty/sourceless ctx is hollow).
export function isGroundedDestination(ctx) {
  return !!(ctx && typeof ctx === 'object' && ctx.element
    && (ctx.tier === 'established-consensus' || ctx.tier === 'researched')
    && Array.isArray(ctx.sources) && ctx.sources.length > 0
    && ctx.sources.every((s) => !!DESTINATION_SOURCES[s]));
}

export function destinationSourcesFor(ctx) {
  if (!ctx || !Array.isArray(ctx.sources)) return [];
  return ctx.sources.map((s) => DESTINATION_SOURCES[s]).filter(Boolean);
}

// Per-decision grounding for the destination decisions that carry a real, citable
// basis. Keyed by decision id (the board attaches these to DESTINATION_DECISIONS
// without editing that array). Fact-gathering calls (travelmix) are absent on purpose.
export const DESTINATION_CONTEXTS = {
  dest_health: { element: 'traveler_health', tier: 'established-consensus', sources: ['cdc-yellowbook', 'cdc-altitude'], note: 'Pace the schedule for heart/lung health and altitude, not age — grounded in CDC travelers’-health guidance.' },
  dest_transport: { element: 'ground_transport_safety', tier: 'established-consensus', sources: ['nhtsa-impaired'], note: 'The late-night ride from the venue is the riskiest logistics gap — arrange group transport early, grounded in NHTSA impaired-driving data.' },
  dest_lodging: { element: 'room_block', tier: 'established-consensus', sources: ['ahla-roomblock'], note: 'Courtesy block (no liability) vs. guaranteed block (firmer rate, attrition risk) — grounded in hotel group-sales practice.' },
};

export function destinationContextFor(id) {
  return DESTINATION_CONTEXTS[id] || null;
}
