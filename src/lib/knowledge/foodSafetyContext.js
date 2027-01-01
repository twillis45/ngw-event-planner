// ─── Food-safety provenance — the verification pass the playbooks promised ───
//
// backyardBbq's own governance note said it plainly: food-safety guidance
// "reflects widely-published USDA-style practice … labeled synthesized until a
// foreground verification pass attaches citations." This is that pass
// (2026-07-28): every claim the playbooks ship was verified against the
// PRIMARY agency text — fsis.usda.gov / fda.gov block automated fetch (403),
// so each page was read in full via a dated June–July 2026 archive copy of the
// canonical URL; the URLs below are the live .gov pages.
//
// Same registry shape as every *_SOURCES; unioned into the admin Grounding
// view via groundingSources.js.

export const FOOD_SAFETY_SOURCES = {
  'fare-reaction': {
    org: 'FARE — Recognizing and Treating Reaction Symptoms',
    url: 'https://www.foodallergy.org/resources/recognizing-and-treating-reaction-symptoms',
    fetched: '2026-12-31',
    sourceClass: 'independent',
    claim: 'Use epinephrine at the first sign of a severe allergic reaction, then call 911.',
  },
  'usda-big-9': {
    org: 'USDA FSIS — Food Allergies: The "Big 9"',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/food-allergies-big-9',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'The nine major food allergens.',
  },
  'cdc-drowning': {
    org: 'CDC — Preventing Drowning',
    url: 'https://www.cdc.gov/drowning/prevention/index.html',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'Do not use a phone or drink alcohol while watching children near water.',
  },
  'ready-winter': {
    org: 'Ready.gov — Winter Weather',
    url: 'https://www.ready.gov/winter-weather',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'Wear layers; shivering, confusion and slurred speech are signs of hypothermia; below 95°F is an emergency; get to a warm room.',
  },
  'noaa-ncei-statewide': {
    org: 'NOAA NCEI — Climate at a Glance, statewide average temperature',
    url: 'https://www.ncei.noaa.gov/access/monitoring/climate-at-a-glance/statewide/mapping',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'Statewide average temperature by month.',
  },
  'nws-lightning-tips': {
    org: 'National Weather Service — Lightning Safety Tips',
    url: 'https://www.weather.gov/safety/lightning-tips',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'Get into a substantial building or a hard-topped vehicle; stay there 30 minutes after the last thunder.',
  },
  'nws-lightning-outdoors': {
    org: 'National Weather Service — Lightning Safety Outdoors',
    url: 'https://www.weather.gov/safety/lightning-outdoors',
    fetched: '2027-01-01',
    sourceClass: 'independent',
    claim: 'Tents and open picnic shelters are not safe from lightning.',
  },
  'fare-shellfish': {
    org: 'FARE — Shellfish Allergy',
    url: 'https://www.foodallergy.org/living-food-allergies/food-allergy-essentials/common-allergens/shellfish',
    fetched: '2026-12-31',
    sourceClass: 'independent',
    claim: 'Being where shellfish is cooking is a risk; the protein could be in the steam.',
  },
  'fda-seafood-serving': {
    org: 'FDA — Selecting and Serving Fresh and Frozen Seafood Safely',
    url: 'https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely',
    fetched: '2026-12-31',
    sourceClass: 'government',
    claim: 'Select and prepare only live crabs. Discard cracked or broken clams, and clams that do not open. Fish is done at 145°F, or when the flesh is clear and separates easily with a fork.',
  },
  'md-seafood-guide': {
    org: 'Maryland Best — Maryland Seafood Guide (PDF)',
    url: 'https://marylandsbest.maryland.gov/wp-content/uploads/MD_Seafood_Guide_2016_web.pdf',
    fetched: '2026-12-31',
    sourceClass: 'government',
    claim: 'Cook live crabs the same day, discard dead crabs before cooking, and never let live and cooked crabs touch.',
  },
  'foodsafety-pregnant': {
    org: 'FoodSafety.gov — Food Safety for Pregnant Women',
    url: 'https://www.foodsafety.gov/people-at-risk/pregnant-women',
    fetched: '2026-12-31',
    sourceClass: 'government',
    claim: 'No refrigerated smoked seafood unless cooked to 165°F, no raw seafood, no premade deli meat or seafood salads, no raw sprouts, eggs cooked firm.',
  },
  'cdc-pregnant-foods': {
    org: 'CDC — Safer Food Choices for Pregnant Women',
    url: 'https://www.cdc.gov/food-safety/foods/pregnant-women.html',
    fetched: '2026-12-31',
    sourceClass: 'government',
    claim: 'Unheated deli meat, cold cuts, hot dogs and fermented sausages are risky in pregnancy, as are premade deli salads, raw sprouts and runny eggs.',
  },
  'lsu-ag-crawfish': {
    org: 'LSU AgCenter — Enjoying Louisiana Crawfish (publication 2353, June 2011)',
    url: 'https://www.lsuagcenter.com/~/media/system/3/8/8/9/3889736fec72246f396a6f349c3eace9/pub2353enjoyinglouisianacrawfishhighres1.pdf',
    fetched: '2026-12-31',
    sourceClass: 'independent',
    claim: 'Discard dead crawfish. After the water returns to a boil, boil gently 5 to 10 minutes, then let stand 6 to 10 minutes.',
  },
  'srac-crawfish': {
    org: 'Southern Regional Aquaculture Center — publication 7301, crawfish (October 2012)',
    url: 'https://southcenters.osu.edu/sites/southc/files/site-library/site-documents/aquaext/crawfish.pdf',
    fetched: '2026-12-31',
    sourceClass: 'independent',
    claim: 'Return to a rapid boil, boil 5 to 7 minutes, then soak 10 to 15 minutes. The page calls these general guidelines.',
  },
  'fsis-danger-zone': {
    org: 'USDA FSIS — "Danger Zone" (40°F–140°F)',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/danger-zone-40f-140f',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Bacteria grow most rapidly between 40°F and 140°F, doubling in as little as 20 minutes. Never leave food out of refrigeration over 2 hours — 1 hour when above 90°F. Keep hot food at or above 140°F (chafing dishes, warming trays, slow cookers); keep cold food at or below 40°F on ice. Reheat thoroughly to 165°F.',
  },
  'fsis-temp-chart': {
    org: 'USDA FSIS — Safe Minimum Internal Temperature Chart (updated 2025-04-14)',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Poultry (incl. ground) 165°F · ground meats 160°F · beef/pork/veal/lamb steaks, chops, roasts 145°F + 3-minute rest · fish & shellfish 145°F · leftovers and casseroles 165°F · eggs 160°F — measured with a food thermometer.',
  },
  'fsis-grilling': {
    org: 'USDA FSIS — Grilling and Food Safety',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/grilling-and-food-safety',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Never use the same platter and utensils for raw and cooked meat or poultry. Cooler doctrine: pack from the refrigerator with enough ice to hold 40°F, shade the cooler, limit openings, raw meat sealed at the bottom; if poultry juice leaks onto another meat, cook that meat to 165°F.',
  },
  'fda-outdoors': {
    org: 'FDA — Handling Food Safely While Eating Outdoors',
    url: 'https://www.fda.gov/food/buy-store-serve-safe-food/handling-food-safely-while-eating-outdoors',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Served cold perishables get 2 hours out — 1 hour above 90°F — then discard. Separate drink and food coolers (drink-cooler openings warm the perishables). Marinate in the refrigerator; never reuse marinade that touched raw meat unless a portion was reserved first.',
  },
  'fsis-leftovers': {
    org: 'USDA FSIS — Leftovers and Food Safety',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Buffets: hot food in chafing dishes/slow cookers/warming trays; cold dishes nested in ice, or small trays replaced often. Refrigerate leftovers within 2 hours; divide big pots into shallow containers to cool fast; reheat to 165°F.',
  },
  'fsis-cooking-groups': {
    org: 'USDA FSIS — Cooking for Groups (the potluck/community-meal guide)',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/cooking-groups',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'USDA’s dedicated guide for volunteers cooking for family reunions, church dinners, and community gatherings — including dishes prepared at home and brought to the event ("7 Food Safety Steps for Successful Community Meals"). The canonical potluck citation.',
  },
  'fsis-big9': {
    org: 'USDA FSIS — Food Allergies: The "Big 9"',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/food-allergies-big-9',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Nine major allergens: milk, eggs, fish, Crustacean shellfish, tree nuts, peanuts, wheat, soybeans, sesame (FASTER Act, effective 2023). Cross-contact = a trace of an allergenic food incorporated into another food not intended to contain it — shared equipment and shared tables are the vector; labeling law does not cover it. (FDA’s allergen page corroborates, verified via 2025-09 archive.)',
  },
  'cdc-four-steps': {
    org: 'CDC — Four Steps to Food Safety',
    url: 'https://www.cdc.gov/food-safety/prevention/index.html',
    fetched: '2026-07-28',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Clean (hands 20 seconds with soap, before/during/after handling food; surfaces often) · Separate · Cook · Chill — the four-step frame both CDC and USDA publish.',
  },
  // Registered 2026-08-21 (Thanksgiving Hosting grounding pass). fsis.usda.gov
  // blocks direct automated fetch; the page text was read in full via the FSIS
  // pages surfaced verbatim in search results plus the agency's own
  // "Let's Talk Turkey" PDF as republished by a county health department.
  'fsis-turkey-thaw': {
    org: 'USDA FSIS — Turkey Basics: Safe Thawing / "Let\'s Talk Turkey" consumer guide',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/poultry/turkey-basics-safe-thawing',
    fetched: '2026-08-21',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'Refrigerator thawing (40°F or below): allow approximately 24 hours for every 4 to 5 pounds — 4-12 lb takes 1-3 days, 12-16 lb takes 3-4 days, 16-20 lb takes 4-5 days, 20-24 lb takes 5-6 days; a thawed bird keeps 1-2 more days refrigerated and may be refrozen. Cold-water thawing: about 30 minutes per pound, bird in a leak-proof wrapper fully submerged, water changed every 30 minutes, cooked IMMEDIATELY after thawing (16 lb ≈ 8 hours). Counter thawing is never safe — the outer layer enters the 40-140°F danger zone while the center is still frozen. Cooked turkey must reach a minimum internal 165°F, measured in the thickest breast, innermost wing, and innermost thigh without touching bone.',
  },
  // Registered 2026-09-17 with the Watch Party cook_method work. The slow-cooker
  // branch tells a host WHEN to start, and the start time is a food-safety fact
  // before it is a convenience one — FSIS is explicit that the appliance takes
  // hours to leave the danger zone, which is exactly why 'switch it on at
  // half-time' is wrong. Agency page, fetched via the MCP path.
  'fsis-slow-cooker': {
    org: 'USDA FSIS — Slow Cookers and Food Safety',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/slow-cookers-and-food-safety',
    fetched: '2026-09-17',
    sourceClass: 'government',   // federal agency - no stake in the answer (5F.9)
    claim: 'A slow cooker runs roughly 170-280°F and MAY TAKE SEVERAL HOURS TO REACH A SAFE, BACTERIA-KILLING TEMPERATURE, which is why ingredients stay refrigerated until they go in and why a late start is a safety problem, not just a timing one. Always thaw meat or poultry first — never cook it from frozen in a slow cooker. High for the first hour then low is recommended for meat and poultry; cooking on low throughout is also safe. Food stays safe as long as the cooker is operating, and held food must sit at or above 140°F. Reheating leftovers IN a slow cooker is not recommended: reheat to 165°F on the stove, in a microwave or in an oven first, then transfer to a preheated cooker to hold.',
  },
};
