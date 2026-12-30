// demo/src/lib/knowledge/quantityProvenance.js
//
// Wave-2w GROUNDING — source the ITEM-QUANTITY provenance (how much to buy per guest).
//
// The Grounding re-score (held 5) found the dimension's coverage capped: ~97 shopping-list
// items carry a `provenance` block on an UNSCORED tier ('trade-heuristic' / 'norm' /
// 'consensus' / 'heuristic') stating a per-guest QUANTITY — "~0.5 lb raw protein/guest",
// "6-8 oz entree", "~1 drink/guest/hour", "~1.5 lb ice/guest". Unlike a taste/choreography
// judgment (crab size, dress code — legitimately un-groundable), a per-guest quantity IS a
// researchable planning norm a seasoned caterer quotes from real portion data. This registers
// REAL, dated sources so those quantity claims can be GROUNDED, exactly like the cost axis.
//
// Same discipline as every other axis: researched only with real cited sources, nothing
// invented; a quantity grounds only when its provenance is tier:'researched' AND cites a
// source id that resolves here.

export const QTY_SOURCES = {
  'webstaurant-protein-2026': {
    org: 'WebstaurantStore — How Much Meat to Serve Per Person (protein portion guide)',
    url: 'https://www.webstaurantstore.com/blog/5410/protein-portion-guide.html',
    fetched: '2026-07-16',
    claim: 'US catering protein per person: ~4–6 oz cooked meat for a plated meal, ~6–8 oz for a buffet, ~1 lb for a barbecue (higher for bone-in — pork ribs 8–16 oz, bone-in ham 5–8 oz vs boneless 4–5 oz, crab legs 16–24 oz, T-bone 12–16 oz — because bone/shell is much of the weight). ~0.5 lb of raw protein/guest as one main in a multi-protein spread is consistent with this once cook loss is accounted for.',
  },
  'webstaurant-portions-2026': {
    org: 'WebstaurantStore — Catering Portion Size Guide (sides, salads, total)',
    url: 'https://www.webstaurantstore.com/article/1013/catering-portion-size-guide.html',
    fetched: '2026-07-16',
    claim: 'US catering per person: ~4–6 oz of a starch and ~4–6 oz of vegetables per side; ~1 cup side salad (~2 cups a main salad); a full buffet meal totals ~1–1.25 lb/person across protein, sides, bread, and dessert.',
  },
  'bar-provision-2026': {
    org: 'The Party Source (100-guest planning guide) + Evite / Omnicalculator / Reventals party-drink calculators (consensus)',
    url: 'https://thepartysource.com/blog/how-much-alcohol-for-100-guests',
    fetched: '2026-07-16',
    claim: 'Standard US party drink provisioning: ~1 drink/guest/hour (≈2 in the first hour, ~5–6 drinks/guest over a 4–5h event); a mixed bar skews ~40% beer with beer+wine ~75% of volume; wine ~1 bottle per ~2.5 drinking guests per hour (≈½ bottle per drinker; a 750ml bottle pours ~5 servings); sparkling wine ~1 bottle per 4–5 guests for a mimosa bar; ~2–3 non-alcoholic servings/guest when alcohol is also offered; ice ~1.5 lb/guest (12–15 bags per 100).',
  },
  // PHASE 5F. Registered because `bar-provision-2026` gives ice ~1.5 lb/guest as a
  // GENERAL party figure, and the corpus's outdoor cooks (Cookout, Juneteenth, Crab
  // Feast, Reunion) all author 2 lb/guest with nothing behind them. This is the
  // outdoor case, from a source that publishes one.
  //
  // WHAT IT ACTUALLY SAYS, and the arithmetic, because the prose range and the worked
  // example do not agree: the page states "one to two pounds of ice per person", but
  // its own outdoor-BBQ worked example is 50 guests -> 15 seven-pound bags = 105 lb =
  // 2.1 lb/guest, i.e. ABOVE the stated ceiling. Its indoor example lands at 2.05
  // lb/guest, so the published examples barely distinguish indoor from outdoor even
  // though the prose says they should.
  //
  // NOT DISINTERESTED. A packaged-ice manufacturer profits from a higher figure. That
  // is why this is registered as `trade` and its claim is worded as a ceiling-leaning
  // planning number rather than a measured mean. It corroborates the corpus's authored
  // 2 lb/guest for outdoor events; it does not independently establish it.
  'reddy-ice-2026': {
    org: 'Reddy Ice LLC (packaged-ice manufacturer) - How Much Ice You Need for a Party',
    url: 'https://www.reddyice.com/how-much-ice-you-need-for-a-party/',
    fetched: '2026-08-01',
    lastVerified: '2026-08-01',
    steward: 'unassigned',
    // COMMERCIAL PRACTITIONER POLICY (5F.9). Declared, so a reviewer sees the standing
    // of what they are approving and the policy gate can enforce it. This source may
    // carry planning guidance; it may not, alone, carry a measured finding.
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: 'States 1-2 lb of ice per person. Its own worked OUTDOOR BBQ example is 50 guests = 15 seven-pound bags = 105 lb, i.e. 2.1 lb/guest; the indoor example computes to 2.05 lb/guest. Supports ~2 lb/guest as a ceiling-leaning planning figure for an outdoor event. Vendor-published and commercially interested in a higher number - corroborating, not independent.',
  },

  // PHASE 5F.7. Registered to cover the DISPOSABLE PLACE-SETTING lines — `p_tableware`
  // (18), `p_cups` (4), `p_napkins` (8) — which author per-guest counts (1.5 sets/guest,
  // 3-4 cups/guest, 1.5-6 napkins/guest) with nothing behind any of them.
  //
  // SCOPE, STATED NARROWLY. This covers PER-GUEST PLACE SETTINGS only. It does NOT
  // reach the 44 `p_cleanup` / `p_paper` / `p_trash` / `p_clean` / `p_dish` lines: those
  // are `qtyFlat: 1, unit: 'kit'` — a packaging decision, not a per-guest rate — so
  // there is no per-guest quantity claim for any source to ground. Their `unitCostRange`
  // is a COST-axis question and belongs to a cost source, not here.
  //
  // NOT DISINTERESTED, and the corpus already has one of these. Like `reddy-ice-2026`,
  // the publisher sells the product and profits from a higher multiplier. Every
  // comparable guide found (Kaya Collection, RedCupLiving, ECO-Lipak, Love Confetti) is
  // also a disposables retailer, and they converge on roughly the same numbers — which
  // is trade consensus among interested parties, not independent corroboration. Treat
  // the multipliers as ceiling-leaning planning figures.
  //
  // IT DOES NOT ENDORSE THE CORPUS'S VALUES. Measured against it: `p_tableware` at 1.5
  // sets/guest matches; `p_napkins` at 1.5-2 sits BELOW its stated 3x, and Game Night's
  // 6/guest sits well ABOVE. Citing this source does not make those values right — the
  // per-line comparison is still a human decision.
  'jollychef-disposables-2026': {
    org: 'JollyChef (disposable-tableware retailer) - Disposable Tableware Math: How Much to Order for Your Event',
    url: 'https://jollychef.com/blogs/how-to-guides/calculate-disposable-tableware-quantity-event-guide',
    fetched: '2026-08-01',
    lastVerified: '2026-08-01',
    steward: 'unassigned',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Per-guest disposable place settings for a standard 3-4h event: dinner plates/bowls guests x1.3 (buffet 1.3-1.5, plated 1.1, appetizer-only small plates 2.5-3.0); cups and cutlery guests x1.5, rising with bar service (non-alcoholic 1.5, beer/wine 2.0, full cocktail bar 2.5-3.0, hot beverages 0.75); napkins guests x3. Worked example, 100 guests / 3h: 130 dinner plates, 150 cups, 150 cutlery sets, 300 napkins. Vendor-published and commercially interested in a higher multiplier; other disposables retailers publish materially the same figures, which is trade consensus among interested parties rather than independent corroboration.',
  },
  // Registered 2026-08-21 (New Year's Eve grounding pass) — the champagne-house
  // statement of pours per bottle, corroborating bar-provision-2026's ~5 servings
  // from the producer side.
  'champagne-pours-2026': {
    org: 'Laurent-Perrier — champagne bottle calculator and serving guide (fetched 2026 edition), corroborated by the Millesima USA serving guide',
    url: 'https://www.laurent-perrier.com/en/guide-and-tips/explore-the-savoir-faire-of-champagne/tasting/champagne-bottle-calculator/',
    fetched: '2026-08-21',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    claim: 'A standard 750ml bottle of champagne or sparkling wine serves five to six flutes at the ~125ml (4.2oz) pour both guides recommend; toast planning runs about one glass per guest, with a bottle per 3-5 people depending on how festive the service is. Producer-published planning guidance, consistent with the US bar-provisioning consensus of ~5 servings a bottle and ~1 sparkling bottle per 4-5 guests.',
  },
  // ─── 2026-09-17 PASS. Three registrations, one per Watch Party quantity claim that
  // was sitting at verificationStatus 'researched' on a single source and could not
  // reach 'cited'. Each corroborates an existing registry entry from an independent
  // publisher, so the claim rests on two sources rather than one.
  //
  // WHY THE WINGS ENTRY MATTERS MOST. webstaurant-protein-2026 DOES state a wing piece
  // count — 6-8 per person as a main course, 3-5 as an appetizer, at 2-3oz a wing. A
  // 2026-09-17 commit asserted it states none; that was read off this registry's summary
  // rather than the page, and it was wrong. The figure below is the page's own.
  'wings-serving-2026': {
    org: 'OnePageParty wing serving guide (2026-01-18) and Handy Chefdom wings-per-person calculator (2026-06-20), independent party-planning publishers, read together with the WebstaurantStore foodservice portion guide',
    url: 'https://www.onepageparty.com/blog/how-many-wings-per-person-calculator',
    corroboratingUrl: 'https://handychefdom.com/chicken-wings-serving-calculator/',
    fetched: '2026-09-17',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'Wings per guest depends ENTIRELY on whether wings are the main food or one dish among several, and the two answers differ by roughly 2x. Wings as the main event: 10-12 split pieces per person (OnePageParty), 9-11 for a wing-night centrepiece (Handy Chefdom), 6-8 whole wings as a main course (WebstaurantStore). Wings alongside a full spread of chips, chili, pizza and dessert: 4-6 split pieces (OnePageParty), 5-6 for a game-day snack plate (Handy Chefdom), 3-5 as an appetizer portion (WebstaurantStore). UNIT CONVERSION, where most published figures disagree with each other: a whole two-joint wing runs about 3.0-3.2oz and splits into two pieces of about 1.5oz, so a pound is roughly 10-12 split pieces or 5-6 whole wings. A watch party that also serves chips, chili, pizza and dessert is the SECOND case, not the first.',
  },
  // ── SODA AND WATER BESIDE BEER (owner, 12/30/2026, "Approve the split") ────
  'princeton-drinkguide-2026': {
    org: 'Princeton University alumni office, Alumni Class Event Catering & Drink Guide (fetched)',
    url: 'https://alumni.princeton.edu/sites/default/files/2026-06/Class-of-1999-Alumni-Event-Catering-Drink-Ordering-Guide.pdf',
    fetched: '2026-12-30',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'Beer and wine reception: 1 non-alcoholic drink a person an hour beside them. Non-alcoholic mix at least 50% water, 25% soda, 25% lemonade, tea or juice.',
  },
  'popupevents-drinks-2026': {
    org: 'PopUp Events, Party Beverage Calculator (updated 12/3/2026; ad-supported planner)',
    url: 'https://popupevents.info/host-toolkit/party-beverage-calculator/',
    fetched: '2026-12-30',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: 'With alcohol served: 0.75 non-alcoholic drinks a guest an hour, about 40% water, 35% soda and sparkling water, 25% juice or tea. 50 guests over 4 hours: 60 waters, 53 sodas.',
  },
  'partypreplist-drinks-2026': {
    org: 'PartyPrepList, Drink Calculator for Party (last reviewed 11/2/2026)',
    url: 'https://partypreplist.com/party-drink-calculator/',
    fetched: '2026-12-30',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    claim: 'About 5 drinks an adult over 4 hours, shared across everything served. 50 adults with beer and wine: 47 sodas, 61 waters, 105 beers. About 1 water a guest indoors and 2 outdoors.',
  },
  'drinks-pace-2026': {
    org: 'Marisol Vega (caterer, Texas Hill Country) party-portions bar calculator, updated July 2026, corroborated by Summer & Cinnamon drinks-per-person guide (2026-03-26), the Czech Drinks event quantity guide (2026-05-27) and the Sipulus drinks-per-hour planning model (2025-09-15)',
    url: 'https://www.party-portions.com/wedding-alcohol-calculator/',
    corroboratingUrl: 'https://summerandcinnamon.com/how-many-drinks-per-person/',
    fetched: '2026-09-17',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: 'The US bar-provisioning convention is TWO drinks per guest in the first hour, then ONE per guest per hour after — not a flat one per hour. Three publishers state it identically: a 3-hour event plans 4 drinks a guest, a 4-hour event 5, a 5-hour event 6. All three also insist on what the number IS: a purchasing convention sized so the bar does not run dry, explicitly "not a law of nature and not a prescription" (party-portions) and "a conservative purchasing allowance, not a prediction or recommendation of how much anyone should consume" (Sipulus, same convention). The caterer publishing the primary figure sells catering and bar service, so the interest runs toward buying more rather than less.',
  },
  // ─── 12/1/2026: POURS PER BOTTLE, for the shared bar-spirits line ─────────
  // (playbooks/barSpirits.js). Owner: "Add liquor but make sure change is
  // systematic and has complete coverage." The bar's spirits are sized as
  // drinks per guest x the spirits share (bar-provision-2026) / pours per
  // 750ml. The pour is the federal standard drink; the count of pours is
  // arithmetic on it, stated below.
  'niaaa-standard-drink-2026': {
    org: 'National Institute on Alcohol Abuse and Alcoholism (NIH), "What Is A Standard Drink?" (updated December 2025)',
    url: 'https://www.niaaa.nih.gov/alcohols-effects-health/what-standard-drink',
    fetched: '2026-12-01',
    sourceClass: 'government',
    claimType: 'planning_guidance',
    claim: 'In the United States one standard drink contains about 14 grams, or about 0.6 fluid ounces, of pure alcohol: a 1.5 fl oz shot of 80-proof distilled spirits (gin, rum, tequila, vodka, whiskey). A 750ml bottle holds 25.4 fl oz, so it pours 16 full 1.5 oz drinks with a little left over; The Party Source\'s 100-guest planning guide (3/14/2026) states the same 16 cocktails a bottle.',
  },
  'ice-party-2026': {
    org: 'Summer & Cinnamon ice-per-person guide (2026-06-02) and the LoveMyDrink party ice guide (2026-08-08), independent party-planning publishers',
    url: 'https://summerandcinnamon.com/how-much-ice-per-person/',
    corroboratingUrl: 'https://lovemydrink.com/how-much-ice-do-you-need-for-a-party-a-practical-guide-for-1050-guests',
    fetched: '2026-09-17',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'Party ice runs 1-3 lb per guest and the figure is set by EVENT TYPE, not by guest count. Indoor dinner party 1 lb; casual party or cookout 1.5 lb; cocktail party, wedding or GAME DAY 2 lb (Summer & Cinnamon). LoveMyDrink puts a typical indoor party at 1.5 lb, a warm outdoor one at 2 lb, and 2.5 lb when bottles and cans also need chilling. Both place an air-conditioned indoor room at the LOW end and add 25-30% above 80F. THE DISTINCTION MOST GUIDES BURY: serving ice (in the glass, about half a pound per iced drink) and chilling ice (around cans in a cooler, about a pound a guest) are separate jobs, and Summer & Cinnamon states plainly that a published "1 lb per person" usually covers one job or the other, not both. Both publishers add a 15-20% melt buffer on top.',
  },
  // ─── 2026-11-18 PASS: THANKSGIVING SIDES, ONE LINE PER DISH. Owner: "Friendsgiving
  // and like events need more traditional sides." Registered to ground the separate
  // side lines in friendsgiving.js and thanksgivingHosting.js. All four pages were read
  // on 11/18/2026; each claim below is what that page says, not a summary of a summary.
  // The UF/IFAS sheet is the only one stated as PURCHASE amounts; the other three give
  // prepared portions, which is why the cooked-cup lines (stuffing, cranberry) are in
  // cups and the produce lines are in pounds.
  'ufifas-holiday-meal-2026': {
    org: 'University of Florida IFAS Extension — "Stress Free Holiday Meal" (amounts to purchase per person for traditional holiday food items)',
    url: 'https://subscribe.ifas.ufl.edu/media/Stress Free Holiday Meal5.pdf',
    fetched: '2026-11-18',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'Purchase amounts per person for a traditional holiday meal: mashed potatoes, one pound of raw potatoes for each three people; vegetable casserole, sweet potato casserole or vegetable sides, 1/2 cup or 4 ounces per serving for EACH vegetable; dressing or stuffing 1/2 to 3/4 cup per person or 6 ounces; gravy 1/4 to 1/3 cup; homemade cranberry relish, 1 pound of cranberries per 5 to 6 people; rolls 1 1/2 per person; garden, gelatin or fruit salad 1/2 cup; macaroni and cheese, macaroni or rice sides 1/2 cup per person; whole turkey 1 lb uncooked per person.',
  },
  'almanac-party-planner-2026': {
    org: 'The Old Farmer\'s Almanac — Party Planner Serving-Size Calculator; Quantity & Portion Chart of Estimates (Catherine Boeckmann, November 5, 2026)',
    url: 'https://www.almanac.com/party-planner-cooking-crowd',
    fetched: '2026-11-18',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: 'Per person: potatoes 1/3 to 1/2 lb (36 lb for 100); mixed vegetables 1/4 to 1/3 lb; asparagus 1/4 to 1/3 lb; carrots 1/4 lb; Brussels sprouts 1/4 lb; dry pasta 1/4 lb, about 1 cup cooked; stuffing 3/4 cup (75 cups for 100); cranberry sauce 1/2 cup (50 cups for 100); gravy 1/3 cup; rolls 2 per person. Corn, cornbread and macaroni and cheese are not listed.',
  },
  'foodnetwork-portion-planner-2026': {
    org: 'Food Network — Thanksgiving Dinner Portion Planner',
    url: 'https://www.foodnetwork.com/thanksgiving/thanksgiving-entertaining/thanksgiving-dinner-portion-planner0',
    fetched: '2026-11-18',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    claim: 'Per guest: about 3/4 cup of mashed potatoes, from one large Yukon gold potato per guest; stuffing about 3/4 cup cooked; cranberry sauce 1/3 to 1/2 cup; about 4 ounces of vegetables in total; about 1 ounce of salad greens; rolls 6 for 4 guests and 12 for 8 (about 1 1/2 each). Cornbread is mentioned only as a heartier substitute for rolls, with no amount; sweet potatoes, mac and cheese and corn are not given amounts.',
  },
  'surlatable-thanksgiving-2026': {
    org: 'Sur La Table — How to Plan Your Thanksgiving Menu (per-person amounts)',
    url: 'https://learn.surlatable.com/thanksgiving-prep-menu-planning/',
    fetched: '2026-11-18',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Per person: stuffing 1/2 to 3/4 cup (3/4 to 1 cup for leftovers); mashed potatoes 1/3 to 1/2 cup (1/2 to 3/4 for potato lovers); cranberry sauce 1/3 to 1/2 cup; gravy 1/3 to 1/2 cup; green beans, asparagus, Brussels sprouts and similar vegetables 3 to 4 oz, or 1/3 to 1/2 cup; green bean casserole 1/3 to 1/2 cup; corn on the cob 1/2 cob; rolls 1 to 2. A cookware retailer; it sells the pans, not the food.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'aap-playful-party-2022': {
    org: 'American Academy of Pediatrics, HealthyChildren.org — Playful Birthday Party Ideas & Tips for Young Children (Last Updated 8/31/2022)',
    url: 'https://www.healthychildren.org/English/family-life/power-of-play/Pages/playful-birthday-party-ideas-and-tips-for-young-children.aspx',
    fetched: '2026-12-10',
    lastVerified: '2026-12-10',
    steward: 'unassigned',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: '"The rule of thumb for babies and toddlers is your child\'s age, plus one. So, if your kiddo is turning 3, four attendees is a good number of kid guests." Big crowds can overwhelm young kids. "Keep the party under 90 minutes for toddlers; school-aged kids can last about 2-3 hours. And be mindful of naptime." Plan around 10-15 minutes for each game or activity. Planning guidance for young children; the page gives no adult count.',
  },
  'emilypost-kids-party': {
    org: 'The Emily Post Institute — Kids\' Birthday Parties (page undated)',
    url: 'https://emilypost.com/advice/kids-birthday-parties',
    fetched: '2026-12-10',
    lastVerified: '2026-12-10',
    steward: 'unassigned',
    sourceClass: 'independent',
    claimType: 'planning_guidance',
    claim: '"The old rule of thumb of inviting \'age plus one\' is still a good one." "Don\'t exclude just one child because he\'s not your good friend. If possible, invite everyone in the group—the whole class, the whole scout team, or everyone on the block." "If you are inviting just some of the class, do not pass the invitations out at school. Mail them or make the invitations by phone." Thank-you notes "are required for any gift that you haven\'t said thanks for in person." Etiquette guidance, not a survey.',
  },
  'vistaprint-bday-bar-2026': {
    org: 'Vistaprint (print and party-supply company) — The complete birthday party planning guide (dated 12/02/2026), drinks and bar',
    url: 'https://www.vistaprint.com/hub/birthday-party-planning-guide/',
    fetched: '2026-12-10',
    lastVerified: '2026-12-10',
    steward: 'unassigned',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: '"Drinks: Budget two drinks per person for the first hour and one for each additional hour. For 40 guests over four hours, that\'s roughly 200 servings, including nonalcoholic drinks." "Simplify the bar: Offer beer, wine, two signature cocktails and nonalcoholic options instead of a full open bar." Vendor planning guidance. Disagrees with thebash-sweet16-bar-2026 (three to four alcoholic drinks per adult for a two- to three-hour party).',
  },
  'thebash-sweet16-bar-2026': {
    org: 'The Bash (vendor marketplace), Diane Hall — Sweet 16 planning checklist, bar line (page undated)',
    url: 'https://www.thebash.com/articles/sweet-16-party-planning-checklist',
    fetched: '2026-12-10',
    lastVerified: '2026-12-10',
    steward: 'unassigned',
    sourceClass: 'commercial_practitioner',
    claimType: 'planning_guidance',
    limitations: ['commercial_interest_disclosed'],
    claim: '"If you choose to serve alcohol to adult guests in attendance, now is the time to hire a bartender and decide on the drink menu. For a two- to three-hour party, the rule of thumb is to buy three bottles of wine for every four adult guests, three to four alcoholic beverages per adult." Applies to the adult guests only; the page does not address minors. Vendor planning guidance. Disagrees with vistaprint-bday-bar-2026 (two drinks the first hour, one per additional hour, including nonalcoholic).',
  },
};

// A quantity provenance is GROUNDED only when it is tier:'researched' AND cites >=1 real
// source id that resolves in QTY_SOURCES (mirrors isGroundedCost / isGroundedTiming; an empty,
// synthesized, or sourceless 'researched' provenance is not grounding).
export function isGroundedItemQty(prov) {
  return !!(prov && typeof prov === 'object'
    && prov.tier === 'researched'
    && Array.isArray(prov.sources) && prov.sources.length > 0
    && prov.sources.every((s) => !!QTY_SOURCES[s]));
}

export function qtySourcesFor(prov) {
  if (!prov || !Array.isArray(prov.sources)) return [];
  return prov.sources.map((s) => QTY_SOURCES[s]).filter(Boolean);
}
