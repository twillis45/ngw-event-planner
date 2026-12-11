// ─── Booking-collapse provenance (failure-modes wave 2, 2026-07-28) ──────────
// What actually happens when a rental host or a vendor fails before the event —
// platform policy pages fetched primary (Airbnb help articles; Vrbo via the
// Expedia newsroom primary while help.vrbo.com was down); federal authority for
// the chargeback clock. This registry is ALSO the research foundation for the
// rental-house intelligence engine (host directive 2026-07-28).

export const BOOKING_RISK_SOURCES = {
  // Registered 11/19/2026 with the Group Trip playbook (G61): the federal
  // consumer-protection page for the rental a group pays for months ahead.
  // Fetched and read verbatim the same day.
  'ftc-travel-scams-2025': {
    org: 'Federal Trade Commission — Avoid Scams When You Travel (September 2025)',
    url: 'https://consumer.ftc.gov/articles/avoid-scams-when-you-travel',
    fetched: '2026-11-19',
    claim: '"Scammers say the only way to pay for your vacation rental is by" wire transfer, gift card, payment app, or cryptocurrency — "That\'s a scam, every time." Search the property\'s address plus the owner or rental company named: "If other ads come up for the same address, it\'s probably a scam", and check the rental company\'s own site for the listing.',
  },
  'airbnb-host-cancel': {
    org: 'Airbnb — Fees and consequences when a Host cancels (help article 990)',
    url: 'https://www.airbnb.com/help/article/990',
    fetched: '2026-07-28',
    claim: 'A host who cancels pays 10% (30+ days out), 25% (30 days–48h), or 50% (under 48h) of the reservation, minimum $50, and risks suspension — but nothing PREVENTS the cancellation. The group’s real exposure is rebooking scarcity close to the date, not the money.',
  },
  'airbnb-rebooking': {
    org: 'Airbnb — Rebooking and Refund Policy for homes (effective 2025-02-06, article 2868)',
    url: 'https://www.airbnb.com/help/article/2868',
    fetched: '2026-07-28',
    claim: 'Host cancellation before check-in: full refund plus rebooking help at comparable pricing. Material inaccuracies (wrong bed count, missing amenities, uninhabitable, undisclosed hazards) qualify for refund or rebooking — but MUST be reported within 72 HOURS of discovery, with evidence. Timestamp what you find on arrival.',
  },
  'airbnb-mde': {
    org: 'Airbnb — Major Disruptive Events Policy (article 1320)',
    url: 'https://www.airbnb.com/help/article/1320',
    fetched: '2026-07-28',
    claim: 'Penalty-free cancellation covers declared emergencies, mandatory evacuations, and UNFORESEEABLE disasters — and explicitly EXCLUDES weather common enough to be foreseeable (a hurricane during hurricane season), personal illness, and transport failures. A beach rental booked in storm season has no platform safety net; that is an insurance question.',
  },
  'airbnb-cancel-tiers': {
    org: 'Airbnb — Cancellation policies for listings (article 475)',
    url: 'https://www.airbnb.com/help/article/475',
    fetched: '2026-07-28',
    claim: 'The listing’s guest-cancellation tier is visible before booking: Flexible (full refund to 24h), Moderate (5 days), Limited (14 days full / 7–14 half, bookings on/after Oct 2025), Firm (30 days full / 7–30 half), Strict (half only 7+ days out). A group booking far out should weigh Flexible/Moderate listings so its own attrition isn’t a total loss.',
  },
  'vrbo-book-confidence': {
    org: 'Vrbo / Expedia Group — Book with Confidence Guarantee (newsroom primary; help system down at fetch)',
    url: 'https://www.expedia.com/newsroom/vrbo-cracks-down-on-properties-that-cancel-on-guests-raises-standards-for-premier-hosts/',
    fetched: '2026-07-28',
    claim: 'Vrbo fines hosts who cancel (scaled by timing), demotes repeat cancelers (Premier requires a ≤1% host-cancel rate), and its guarantee provides rebooking help when a host cancels close to the stay (~30 days), lodging help at a failed check-in, and fraud protection — ONLY for stays booked and paid through Vrbo’s checkout.',
  },
  'cfpb-fcba': {
    org: 'CFPB — disputing a credit card charge (Fair Credit Billing Act)',
    url: 'https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/',
    fetched: '2026-07-28',
    claim: 'A billing-error dispute must be written within 60 days of the statement carrying the charge — an event deposit paid months out can age past the window before a vendor folds. Pay vendor deposits by credit card, never cash or app transfers.',
  },
  'markel-vendor-gifts': {
    org: 'Markel Insurance — gift theft prevention + vendor bankruptcy coverage (insurer primary)',
    url: 'https://www.markel.com/insights-and-resources/insights/wedding-gifts-stolen',
    fetched: '2026-07-28',
    claim: 'Vendor bankruptcy is an insurable peril under event cancellation coverage (policies from ~$130, purchasable to 14 days out). Gift-theft prevention: a named gift attendant, a locked card box, the table in a populated corner away from exits, registry gifts shipped home.',
  },
  // --- Added 2026-12-10: birthday age-band and Couples Trip sources (re-read page by page; step 1, no playbook edits) ---
  'dot-refunds-24h': {
    org: 'U.S. Department of Transportation — Refunds (Last updated November 7, 2025)',
    url: 'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"For airline tickets that are purchased at least seven days before a flight\'s scheduled departure date and time, airlines are required to either" allow a full-refund cancellation without penalty for 24 hours, or hold the reservation at the quoted price for 24 hours; "Airlines are not required to offer both a hold and a refund option." The 24-hour requirement "does not apply to tickets booked through online travel agencies, travel agents, or other third-party agents." A consumer is entitled to a refund if the airline cancels or significantly changes a flight and the consumer does not accept the alternative; a refund on a credit card purchase is due within 7 business days. Airlines are not required to make changes to a ticket free of charge.',
  },
  'naic-travel-insurance-2026': {
    org: 'National Association of Insurance Commissioners — Should I Get Travel Insurance? (June 16, 2026)',
    url: 'https://content.naic.org/article/should-i-get-travel-insurance',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Policies usually cost 5% to 10% of the total trip price"; "Only you can decide if travel insurance is right for you." Cancel for Any Reason "must typically be purchased within a certain period after booking", "typically only reimburses a portion of your trip expenses", and you are "generally required to insure all of your prepaid, non-refundable trip expenses." Common exclusions: pre-existing health conditions, pandemics, civil and political unrest, pregnancy and childbirth. "Some credit cards offer trip cancellation and lost baggage coverage"; check the card policy. Buying early may help; once a storm is named, coverage likely will not apply.',
  },
  'nerdwallet-cfar-2026': {
    org: 'NerdWallet (editorial, earns referral revenue from insurance and card partners) — Cancel For Any Reason travel insurance explained (Updated Jun 16, 2026)',
    url: 'https://www.nerdwallet.com/travel/learn/cancel-for-any-reason-cfar-travel-insurance-explained',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"Different policies have varying reimbursement percentages ranging from 50% to 75%"; you usually need to cancel "at least two days in advance"; "You have a limited number of days (10 to 21 days depending on the policy) after purchasing a nonrefundable trip to add the [cancel-for-any-reason] option"; you must insure the entire nonrefundable cost of the trip. Price: the takeaways box says "Expect to pay another 3% of your trip cost," while the cost section says cancel-for-any-reason "will likely add about 40%-50% to your total travel insurance bill" and total insurance plus cancel-for-any-reason "will be 6% to 12% of your trip"; the page is internally inconsistent on price.',
  },
  'nerdwallet-travel-insurance-2026': {
    org: 'NerdWallet (editorial, earns referral revenue from insurance and card partners) — travel insurance guide (Updated Jul 13, 2026)',
    url: 'https://www.nerdwallet.com/travel/learn/travel-insurance',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: 'Using Squaremouth data (June 2024 to June 2025), travelers spent an average of $414 for comprehensive coverage versus $92 for medical-only; "Comprehensive plans typically cost between 4% and 10% of the insured trip cost." "Skip it if you buy flexible airfare and hotels, already have coverage or only book refundable activities."',
  },
  'squaremouth-preex-2026': {
    org: 'Squaremouth (travel insurance comparison site) — pre-existing condition waiver (Last updated: November 20, 2026)',
    url: 'https://www.squaremouth.com/travel-insurance-benefits/pre-existing-condition',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"To be eligible for Pre-existing Condition coverage, you generally must purchase coverage within 14-21 days of your initial trip deposit. Plans may also require you to insure your full trip cost and have primary health insurance." The page\'s plan table lists 14 days, 21 days, or "Before the final trip payment" depending on the plan. The page gives no Cancel for Any Reason purchase window.',
  },
  'smartertravel-preex-2019': {
    org: 'SmarterTravel, Ed Perkins — travel insurance with a pre-existing condition (Aug 16, 2019)',
    url: 'https://www.smartertravel.com/travel-insurance-with-a-pre-existing-condition/',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: 'Quotes one insurer\'s terms for a pre-existing-condition waiver: "You purchased your plan within 14 days of making your first trip payment or first trip deposit," and the waiver requires trip cancellation coverage for "the full cost of all your nonrefundable trip arrangements." Deadlines vary by company "from seven to 14 days." A 2019 article; the insurer terms may have changed.',
  },
  'cdc-yellowbook-insurance-2026': {
    org: 'CDC Yellow Book 2026 — Travel Insurance, Travel Health Insurance, and Medical Evacuation Insurance (Apr. 23, 2025)',
    url: 'https://www.cdc.gov/yellow-book/hcp/health-care-abroad/travel-insurance.html',
    fetched: '2026-12-10',
    sourceClass: 'independent',
    claim: '"Credit card companies may offer travel protection benefits under specific conditions" but "Travelers should not consider credit card benefits as a substitute" for a travel disruption, travel health or medical evacuation policy. "Comprehensive" policies "can cost up to 8% when cancellation for a list of reasons is met and up to 15% of the cost of the trip for cancellation for any reason." Medical evacuation can cost from $25,000 within North America to over $250,000 for remote locations. On cruise ships "the cost for medical treatment delivered onboard a ship might not be included in the price of a passenger\'s ticket." Specialized policies "might be particularly beneficial" to travelers with preexisting conditions, who are pregnant, over 65, or planning extended time abroad.',
  },
  'tpg-surprise-2021': {
    org: 'The Points Guy (card-affiliate travel site), Summer Hull — how to give a surprise trip (December 13, 2021)',
    url: 'https://thepointsguy.com/travel/how-to-give-surprise-trip',
    fetched: '2026-12-10',
    sourceClass: 'commercial_practitioner',
    limitations: ['commercial_interest_disclosed'],
    claim: '"Confirm the recipient\'s availability, travel documents and willingness before making nonrefundable bookings." You can still surprise them with the idea of the trip, "but don\'t make the actual bookings (or at least any nonrefundable reservations) until you know for sure they want to go and are available." Do not use their frequent flyer numbers or points because "they are likely to see the redemption in their account or inbox."',
  },
};
