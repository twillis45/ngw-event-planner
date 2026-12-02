// Wedding — Event OS host playbook (data only).
//
// A full-service, vendor-led wedding. Unlike home-hosted playbooks, almost none
// of the spend or effort is per-guest groceries — it lives in DECISIONS,
// MILESTONES (a 12-month → week-of timeline), VENDORS, and RISKS. The lens is
// large-scale / celebrity wedding planning practice (Mindy Weiss, Bryan
// Rafanelli, Preston Bailey): book the venue + date FIRST, then lock the vendors
// that book out a year (photographer, caterer, planner, band), gate everything on
// budget + guest count, drive the day from a tight run-of-show, and protect the
// date with a rain plan, a final-headcount lock, and an emergency kit.
//
// `purchases` is intentionally MINIMAL (favors, welcome bags, day-of emergency
// kit, signage, guest book) — the real intelligence is in vendors/decisions/
// milestones/risks. US norms ground the bar (~1 drink/guest/hr, ~7 over a 5h
// reception), the champagne toast (~1 bottle per 6–8 guests), and the run-of-show.
// Authored as synthesized trade practice — no fabricated citations. ESM default
// export.
import { SCHEDULE_WORD, THE_SCHEDULE } from '../../scheduleWords';

const wedding = {
  type: 'Wedding',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  vegMain: 'Wild mushroom & spinach wellington',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Wild mushroom & spinach wellington (vegan puff pastry)',
  // Bought items its label must be checked for (pastry: butter; buns: eggs or milk; tortillas: lard).
  vegMainVeganCheck: ['pastry'],
  solveFamily: 'wedding',
  family: 'full_service',
  recordKind: 'client',
  version: '1.0.0',
  meta: {
    summary: `A full-service, vendor-led wedding. The weight is in decisions, a back-from-the-date timeline, and the vendor team — not per-guest groceries. Book venue + date first, lock the year-out vendors (photographer, caterer, planner, band) next, gate on budget + guest count, then drive the day from a tight ${SCHEDULE_WORD} with a rain plan and a final-headcount lock.`,
    typicalGuests: { low: 50, default: 120, high: 250 },
    typicalDurationHours: 8,
    leadTimeDays: 365,
    hostDifficulty: 'high',
    perGuestCost: { low: 150, high: 500, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The first look — just the two of them, before anyone else arrives.',
    'The vows — no one else in the room.',
    'The first dance when only they exist.',
    'The moment they walk back down the aisle and it\'s done and it\'s real.',
    'Late in the reception, the dance floor is full and they stop and look at each other.',
  ],

  decisions: [
    { id: 'budget', ask: 'What’s the number, and who is paying it?', label: 'Total budget + who pays', options: ['Under $25k', '$25k–$50k', '$50k–$100k', '$100k+'], default: '$25k–$50k', when: 'T-365d', blocks: ['venue', 'guestcount', 'vendor_team', 'catering_style'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'It sets the guest-count ceiling and which vendors are reachable, and who pays makes it a delicate family conversation.', tier: 'reasoned' }, why: 'The first gate. Budget sets the guest-count ceiling and which vendors are reachable — every later decision back-solves from this number.' },
    { id: 'guestcount', ask: 'How many are you inviting — 50, 120, or 250?', label: 'Guest-count target (the budget gate)', options: ['Intimate (≤50)', 'Mid (50–120)', 'Large (120–250)', 'Grand (250+)'], default: 'Mid (50–120)', when: 'T-365d', dependsOn: ['budget'], blocks: ['venue', 'catering_style', 'bar'], weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'The biggest cost lever, and who makes the list (and who gets cut) is personal, so the couple owns it.', tier: 'reasoned' }, why: 'Headcount × per-head is the biggest cost lever. Set the target BEFORE touring venues: a venue for 80 won\'t fit 200, and per-head catering and bar scale directly off it.' },
    { id: 'venue', ask: 'Where are you getting married, and on what date?', label: 'Venue + date (book FIRST)', options: ['Full-service venue (in-house catering)', 'Raw / blank-canvas venue (bring everything)', 'Hotel / resort', 'Private estate / backyard', 'Destination'], default: 'Full-service venue (in-house catering)', when: 'T-365d', blocks: ['vendor_team', 'catering_style', 'rain_plan'], weight: 'high', reversibility: 'locked', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'The date and place are the hardest to get and every vendor\'s availability anchors to them; once a deposit is signed, it doesn\'t move.', tier: 'reasoned' }, why: 'Book the venue and date first: they\'re hardest to get and anchor every other vendor. A full-service venue folds in catering and rentals; a blank-canvas venue means you source it all.' },
    { id: 'vision', ask: 'Black-tie, garden romantic, modern, rustic, or traditional?', label: 'Style + formality (the design brief)', options: ['Black-tie / formal', 'Garden / romantic', 'Modern / minimal', 'Rustic / barn', 'Cultural / traditional'], default: 'Garden / romantic', when: 'T-330d', dependsOn: ['venue'], blocks: ['vendor_team'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'It briefs every creative vendor and expresses the couple\'s taste, but you can still reshape it before contracts lock.', tier: 'reasoned' }, why: 'The design language that briefs the florist, stationery, attire, and rentals, so the event reads as one idea, not a pile of pretty things.' },
    { id: 'vendor_team', ask: 'A full planner, a month-of coordinator, or family?', label: 'The vendor team (lock the year-out ones)', options: ['Planner-led (full)', 'Month-of coordinator', 'Venue coordinator only', 'DIY / family'], default: 'Month-of coordinator', defaultWhy: 'A month-of coordinator is the default as the floor, not the recommendation: someone other than the couple has to run the day. Change it to a full planner for a blank-canvas venue or a long vendor list; either is signed early, so price it before year-out vendors take the budget.', when: 'T-300d', dependsOn: ['budget', 'venue'], blocks: [], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Photographer, caterer, and band book far ahead, so reserving early is high-stakes; a month-of coordinator is a safe floor.', tier: 'reasoned' }, why: 'Photographer, caterer, planner, and band or DJ book out ~a year, so reserve them right after the date; at minimum, a month-of coordinator runs the day so the couple doesn\'t.' },
    { id: 'ceremony', label: 'Ceremony type + officiant', ask: 'What kind of ceremony, and who will lead it?', options: ['Religious / house of worship', 'Civil', 'Symbolic / personal', 'Cultural / traditional'], default: 'Symbolic / personal', when: 'T-300d', dependsOn: ['venue'], blocks: ['run_of_show'], weight: 'high', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'needs-host', deliversHeartMoment: true, priorityBasis: { rationale: 'This is the vows and who stands up to lead them — the reason everyone is in the room; protect it above the logistics that surround it.', tier: 'reasoned' }, why: 'Sets the officiant, any required premarital steps, ceremony length (20–30 min civil, 45–60 religious), and whether ceremony and reception share a site.' },
    { id: 'catering_style', servedByCaterer: true, ask: 'Plated and seated, buffet, family-style, or stations?', label: 'Catering style', options: ['Plated / seated', 'Buffet', 'Family-style', 'Stations / heavy passed'], default: 'Plated / seated', when: 'T-240d', dependsOn: ['guestcount', 'budget'], blocks: ['rentals'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'A real budget lever (per-head cost, staffing, rentals, pacing), with a standard plated dinner as a safe default.', tier: 'reasoned' }, why: 'Sets per-head cost, staffing, rentals, and pacing: plated runs ~90 min of service, buffet ~45. Tasting and final menu follow.',
      // AUTHORED per-option planner knowledge (grounds the option display — no per-render
      // invention). Each note is the style's real distinguishing tradeoff: what it's good for
      // and the cost. `defaultWhy` explains WHY the app derives Plated as the safe pick.
      optionNotes: {
        'Plated / seated': 'Most formal · seated, coursed service · most staff & place settings',
        'Buffet': 'Casual · guests self-serve · lighter staff · faster (~45 min)',
        'Family-style': 'Warm & shared · platters per table · mid staff, larger tables',
        'Stations / heavy passed': 'High-energy grazing · no seated meal · most rentals & mingling',
      },
      defaultWhy: 'A plated dinner is the safe default for a formal wedding: clean per-head costs and controlled pacing. Change it for a more casual, mingling feel.' },
    { id: 'bar', drinksCall: true, ask: 'Open bar, beer and wine with a signature, cash bar, or dry?', label: 'Bar service', options: ['Open bar (full)', 'Beer + wine + signature', 'Cash bar', 'Dry'], default: 'Beer + wine + signature', defaultWhy: 'Beer, wine, and one signature is the default: it serves the room without the full spirits bill. Change it if the venue sells only its own alcohol packages, or a dry reception is right for this family.', when: 'T-180d', dependsOn: ['budget'], blocks: ['bar_purchases'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Often the second-largest line after catering, but beer-plus-wine-plus-a-signature is a safe, adjustable default the app can propose.', tier: 'reasoned' }, why: 'Often the second-largest line after catering. Drives alcohol volume (~1 drink/guest/hr, ~7 over a 5h reception) and whether you or the venue supply alcohol.' },
    { id: 'music', ask: 'A live band, a DJ, or a playlist you run yourselves?', label: 'Music — band or DJ', options: ['Live band', 'DJ', 'Band ceremony + DJ reception', 'Acoustic / DIY playlist'], default: 'DJ', defaultWhy: 'A DJ is the default: one booking covers entrances, first dance, toasts, and the dance floor at a fraction of a band\'s cost. Change it if a live band is the point; bands book about a year out.', when: 'T-330d', dependsOn: ['budget'], blocks: ['run_of_show'], weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: `It drives dance-floor energy and ${SCHEDULE_WORD} cues; a DJ is the safe default, while a band books far ahead and costs multiples to swap in late.`, tier: 'reasoned' }, why: `Drives the dance-floor energy and ${THE_SCHEDULE} cues (entrances, first dance, toasts). Bands book a year out and cost multiples of a DJ.` },
  ],

  milestones: [
    { id: 'w_budget', name: 'Set budget, guest-count target, vision', facts: ['guest-count'], offsetDays: 365, owner: 'couple', category: 'planning', risk: { ifDelayed: 'Touring venues blind; overspending before the gate is set', severity: 'high' } },
    { id: 'w_venue', name: 'Book venue + lock the date', offsetDays: 365, owner: 'couple', dependsOn: ['w_budget'], category: 'venue', risk: { ifDelayed: 'Preferred date/venue gone — peak dates book 12–18 mo out', severity: 'high' } },
    { id: 'w_keyvendors', name: 'Book the year-out vendors (planner, photographer, caterer, band)', offsetDays: 300, owner: 'couple', dependsOn: ['w_venue'], category: 'vendor', risk: { ifDelayed: 'Top photographers/caterers/bands fully booked for the date', severity: 'high' } },
    { id: 'w_attire', name: 'Order attire (dress + alterations lead time)', offsetDays: 240, owner: 'couple', dependsOn: ['w_venue'], category: 'planning', risk: { ifDelayed: 'Dress won\'t arrive with time for alterations (~6–8 mo)', severity: 'med' } },
    { id: 'w_design', name: 'Lock design: florist, rentals, stationery, cake', offsetDays: 180, owner: 'planner', dependsOn: ['w_keyvendors'], category: 'vendor', risk: { ifDelayed: 'Florist/baker booked; invitations slip past mail window', severity: 'med' } },
    { id: 'w_invites', name: 'Send invitations + open RSVP', offsetDays: 90, owner: 'couple', dependsOn: ['w_design'], category: 'guest', risk: { ifDelayed: 'RSVPs land too late to give caterer a real count', severity: 'high' } },
    { id: 'w_details', name: 'Tasting, hair/makeup trial, timeline, seating draft', offsetDays: 60, owner: 'planner', dependsOn: ['w_invites'], category: 'planning', risk: { ifDelayed: `No ${SCHEDULE_WORD}; vendors arrive without a plan`, severity: 'med' } },
    { id: 'w_finalcount', name: 'Final headcount + final vendor payments', offsetDays: 14, owner: 'couple', dependsOn: ['w_details'], category: 'vendor', risk: { ifDelayed: 'Locked into wrong count; vendors unpaid = day-of disputes', severity: 'high' } },
    { id: 'w_runofshow', name: `Distribute ${THE_SCHEDULE}; confirm all vendor arrivals + rain plan`, offsetDays: 7, owner: 'planner', dependsOn: ['w_finalcount'], category: 'planning', risk: { ifDelayed: 'Vendors uncoordinated; no weather fallback decided', severity: 'high' } },
    { id: 'w_rehearsal', name: 'Rehearsal + welcome bags + emergency kit packed', offsetDays: 1, owner: 'planner', dependsOn: ['w_runofshow'], category: 'setup', risk: { ifDelayed: 'Processional chaos; nothing staged for the morning', severity: 'med' } },
    { id: 'event', name: 'The wedding day', offsetDays: 0, owner: 'planner', dependsOn: ['w_rehearsal'], category: 'event', risk: null },

    // ── AFTER THE DAY ────────────────────────────────────────────────────────
    // NEGATIVE offsetDays = days AFTER the wedding. Everything below was work
    // the plan used to drop the moment the send-off ended: the rental linens
    // still in the trunk, the caterer's last invoice, the card box nobody has
    // opened, the license that is not filed until the officiant mails it.
    // Owner stays 'couple' here — this is their name, their money, and their
    // thank-you list, and the coordinator's contract usually ends at load-out.
    { id: 'w_after_returns', name: 'Return the rentals, the attire, and everything that was only borrowed', offsetDays: -2, owner: 'couple', dependsOn: ['event'], category: 'vendor', risk: { ifDelayed: 'Late-return fees on rentals, and a lost-item charge for anything that never comes back', severity: 'med' } },
    { id: 'w_after_balances', name: 'Settle the last vendor money — final balances, gratuities, and the deposits owed back to you', offsetDays: -5, owner: 'couple', dependsOn: ['event'], category: 'vendor', risk: { ifDelayed: 'Damage deposits quietly kept, and a vendor you loved chasing you for a balance', severity: 'high' } },
    { id: 'w_after_gifts', name: 'Log every gift and card against the guest list before the pile is unpacked', offsetDays: -7, owner: 'couple', dependsOn: ['event'], category: 'guest', risk: { ifDelayed: 'Cards separate from boxes and nobody can say who gave what — the thank-you notes go out wrong or not at all', severity: 'high' } },
    { id: 'w_after_records', name: 'File the marriage license, chase the gallery, and start the name change', facts: ['replies-chased'], offsetDays: -30, owner: 'couple', dependsOn: ['event'], category: 'planning', risk: { ifDelayed: 'An unfiled license means no marriage certificate, and every name change and benefits update waits on that certificate', severity: 'high' } },
  ],

  tasks: [
    // Split in two (owner, 11/21/2026), like Reunion's food step: the two calls
    // clear it once both are picked, and the brief is its own step, due the same day.
    { id: 't_budget', target: 'money', facts: ['calls-answered'], answeredBy: ['budget', 'guestcount'], milestoneId: 'w_budget', phase: 'planning', label: 'Agree total budget, who pays, and the guest-count target', when: 'T-365d' },
    { id: 't_vision_brief', target: 'call:vision', facts: [], milestoneId: 'w_budget', phase: 'planning', label: 'Write the vision brief', when: 'T-365d' },
    { id: 't_venue', target: 'vendors', facts: [], milestoneId: 'w_venue', phase: 'venue', label: 'Tour, compare, sign venue contract + deposit; lock the date', when: 'T-365d' },
    // `books` names the roles the label lists, in its words: the step says only
    // the ones not yet booked (event.vendors) and is done when all are.
    { id: 't_keyvendors', target: 'vendors', facts: ['roles-listed'], catererOut: ['host-cooks'], coversCaterer: true, otherVendors: ['planner', 'photographer', 'band/DJ'], labelWithoutCaterer: 'Sign planner, photographer, band/DJ (these book a year out)', booksWithoutCaterer: ['planner', 'photographer', 'band/DJ'], milestoneId: 'w_keyvendors', phase: 'vendor', label: 'Sign planner, photographer, caterer, band/DJ (these book a year out)', books: ['planner', 'photographer', 'caterer', 'band/DJ'], when: 'T-300d' },
    { id: 't_attire', target: 'vendors-tab', facts: [], milestoneId: 'w_attire', phase: 'planning', label: 'Order dress/attire; schedule alterations runway', when: 'T-240d' },
    { id: 't_design', target: 'vendors', facts: ['roles:florist+baker+officiant'], milestoneId: 'w_design', phase: 'vendor', label: 'Book florist, rentals, baker, officiant; order stationery; build registry + website', when: 'T-180d' },
    { id: 't_invites', target: 'invite', facts: [], milestoneId: 'w_invites', phase: 'guest', label: 'Mail invitations 6–8 wks out; track RSVPs + meal choices', when: 'T-90d' },
    { id: 't_details', target: 'build-day', facts: [], milestoneId: 'w_details', phase: 'planning', label: `Menu tasting, hair/makeup trial, build ${THE_SCHEDULE}, draft seating chart`, when: 'T-60d' },
    { id: 't_finalcount', target: 'vendors', facts: [], catererOut: ['host-cooks', 'none-hired'], coversCaterer: true, otherVendors: ['other vendors'], labelWithoutCaterer: 'Pay remaining vendor balances; prep tip envelopes', milestoneId: 'w_finalcount', phase: 'vendor', label: 'Give caterer FINAL headcount; pay remaining vendor balances; prep tip envelopes', when: 'T-14d' },
    { id: 't_runofshow', target: 'build-day', facts: [], milestoneId: 'w_runofshow', phase: 'planning', label: `Send ${THE_SCHEDULE} to every vendor; confirm arrival times; DECIDE the rain plan`, when: 'T-7d' },
    { id: 't_rehearsal', target: 'list', facts: [], milestoneId: 'w_rehearsal', phase: 'setup', label: 'Rehearsal + dinner; pack emergency kit; stage welcome bags, favors, signage, seating cards', when: 'T-1d' },
    { id: 't_dayof', target: 'day', facts: [], milestoneId: 'event', phase: 'event', label: 'Hair/makeup → first look → ceremony → cocktail → reception → toasts → first dance → cake → send-off', when: 'T0' },
    { id: 't_after_rentals', target: 'vendors', facts: [], whenRented: true, milestoneId: 'w_after_returns', phase: 'vendor', label: 'Return the rentals on the contract\'s clock — linens, glassware, chairs, arch — and count them against the rental sheet before they leave, because a missing dozen forks is billed at replacement price', when: 'T0 +2d' },
    { id: 't_after_dress', target: 'list', facts: [], milestoneId: 'w_after_returns', phase: 'vendor', label: 'Get the dress and the rented suits out of the car: suits back by their return date, and the dress to the cleaner for preservation while the champagne and grass stains are still fresh', when: 'T0 +2d' },
    { id: 't_after_borrowed', target: 'borrowed', facts: ['borrowed-back'], milestoneId: 'w_after_returns', phase: 'vendor', label: 'Give back what family lent you — the cake stand, the veil, the frames from the memory table, the coolers — with a note of whose is whose', when: 'T0 +2d' },
    { id: 't_after_balances', target: 'money', facts: ['nothing-owed'], milestoneId: 'w_after_balances', phase: 'vendor', label: 'Pay any final balance that came due after the day: overtime hours, the extra bar consumption, the vendor meals nobody counted', when: 'T0 +5d' },
    { id: 't_after_tips', target: 'none', facts: [], milestoneId: 'w_after_balances', phase: 'vendor', label: 'Send gratuities to anyone the tip envelopes missed — the setup crew, the second shooter, the person who parked cars all night', when: 'T0 +5d' },
    { id: 't_after_deposits', target: 'vendors', facts: ['deposits-paid'], milestoneId: 'w_after_balances', phase: 'vendor', label: 'Chase the money coming back to you: the venue damage deposit and any rental security hold, both of which are refunded only if you ask', when: 'T0 +5d' },
    { id: 't_after_giftlog', target: 'guests', facts: ['guest-count'], milestoneId: 'w_after_gifts', phase: 'guest', label: 'Open the card box with the guest list open beside it: write down the giver and the gift as each envelope is opened, and never separate a card from its box first', when: 'T0 +7d' },
    { id: 't_after_shipped', target: 'guest-list', facts: [], milestoneId: 'w_after_gifts', phase: 'guest', label: 'Add the gifts that came by mail from the registry and from guests who could not travel — they are the easiest ones to leave off the thank-you list', when: 'T0 +7d' },
    { id: 't_after_thanks', target: 'guest-list', facts: [], milestoneId: 'w_after_gifts', phase: 'guest', label: 'Write the thank-you notes off that log, naming the actual gift, and start with the people who traveled to be there', when: 'T0 +7d' },
    // A symbolic ceremony files no license and changes no names; these two
    // retire once she ANSWERS it (the default never retires them).
    { id: 't_after_license', target: 'none', facts: [], milestoneId: 'w_after_records', phase: 'planning', standsDownWhen: { id: 'ceremony', in: ['Symbolic / personal'] }, label: 'Confirm the officiant filed the signed license with the county, then order two or three certified copies of the marriage certificate — every name change asks for an original, not a photocopy', when: 'T0 +30d' },
    { id: 't_after_namechange', target: 'none', facts: [], milestoneId: 'w_after_records', phase: 'planning', standsDownWhen: { id: 'ceremony', in: ['Symbolic / personal'] }, label: 'If anyone is changing their name, do it in order: Social Security first, then the driver\'s license, then passport, banks, and payroll', when: 'T0 +30d' },
    { id: 't_after_gallery', target: 'vendors', facts: [], milestoneId: 'w_after_records', phase: 'planning', label: 'Hold the photographer and videographer to the delivery date in their contract, and send them the shortlist of shots you want first for family who are waiting', when: 'T0 +30d' },
    { id: 't_after_preserve', target: 'none', facts: [], milestoneId: 'w_after_returns', phase: 'vendor', label: 'Deal with the things that spoil: the top tier of the cake wrapped and frozen, and the bouquet to a preserver — drying and pressing both want the flowers within days, not weeks', when: 'T0 +2d' },
  ],

  purchases: [
    { id: 'p_favors', item: 'Guest favors', category: 'decor', qtyPerGuest: 1, unit: 'favor', where: ['Etsy', 'Party store', 'Specialty / local'], unitCostRange: [1, 5], essential: false, buyAt: 'T-3d', note: 'Order well ahead if custom; the 3 days out window is for pickup/assembly, not first purchase.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['zola-favors-2026', 'theknot-realweddings-2025'], lastVerified: '2026-08-14', claim: 'US wedding favors run $1-5 per guest, with $3 the typical mid-range spend; 56% of couples keep favors at $5 or less per guest.', sufficientWhen: 'Re-checked against the next Zola registry/gifting survey and The Knot Real Weddings study; pricing policy treats commercial prices as stale after 45 days, so re-verify the band before quoting it as current.' } },
    { id: 'p_welcomebags', item: 'Welcome bags (out-of-town guests)', category: 'logistics', qtyFlat: 1, qtyPer: 4, unit: 'bag', where: ['Amazon', 'Party store', 'Grocery'], unitCostRange: [15, 35], essential: false, buyAt: 'T-3d', note: 'One per hotel room for traveling guests — water, snacks, a map/itinerary card. Assemble the day before.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-welcomebags-2026', 'pacificgiftbox-welcomebags-2026'], lastVerified: '2026-08-15', claim: 'Most US couples spend $15-35 per bag on wedding welcome bags; under $15 is achievable for a simple build and curated/assembled boxes start around $50.', sufficientWhen: 'Re-checked against the next welcome-bag cost guides; pricing policy treats commercial prices as stale after 45 days. Note the published bands EXCLUDE assembly labour and hotel delivery coordination.' } },
    { id: 'p_emergencykit', item: 'Day-of emergency kit', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Pharmacy', 'Amazon', 'Grocery'], unitCostRange: [20, 45], essential: true, buyAt: 'T-3d', note: 'Commonly forgotten. Sewing kit, safety pins, fashion tape, stain remover, pain reliever, bobby pins, hairspray, blotting papers, deodorant, breath mints, Band-Aids, phone charger, scissors, extra earring backs. Pack at rehearsal.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['myweddingkit-emergency-2026', 'amazon-emergencykit-2026'], lastVerified: '2026-08-15', claim: 'A day-of emergency kit costs $20-45: ~$25-40 to build from drugstore items, or $13-35 for a pre-assembled retail kit. Boutique pre-made kits run $60-100 and are the exception, not the band.', sufficientWhen: 'Re-priced against drugstore and marketplace listings; commercial prices are stale after 45 days under the pricing policy.' } },
    { id: 'p_signage', item: 'Signage (welcome sign, seating chart, directional)', category: 'decor', qtyFlat: 4, unit: 'sign', where: ['Etsy', 'Print shop', 'Sign maker'], unitCostRange: [25, 120], essential: false, buyAt: 'T-3d', note: 'Welcome sign, seating chart, bar/menu, and directional signs — proofread names against the FINAL list.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['printitmyway-signs-2026', 'weddingsigns-materials-2026'], lastVerified: '2026-08-15', claim: 'Wedding signage spans $25-120 for a typical welcome sign: foam board $12-25, wood $22-48, acrylic $28-65 by material, with finished welcome signs $75-145. Acrylic seating charts run higher, $125-185.', sufficientWhen: 'Re-checked against sign-maker price lists; note a full acrylic seating chart sits ABOVE this band and should be priced separately if the couple wants one.' } },
    { id: 'p_guestbook', item: 'Guest book + pens', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Etsy', 'Bookstore', 'Party store'], unitCostRange: [15, 50], essential: false, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['costhelper-guestbook-2026', 'mixbook-guestbook-2026'], lastVerified: '2026-08-15', claim: 'Wedding guest books run $15-50 for basic through moderately priced books; luxury leather or gold-foil editions reach $100-200 and audio/digital guest books are priced separately.', sufficientWhen: 'Re-checked against retail guest-book pricing; the band deliberately covers basic-to-moderate, not luxury or digital alternatives.' } },
    { id: 'p_toast_champagne', item: 'Toast champagne / sparkling (if self-supplied)', category: 'beverage', qtyPerGuest: 0.14, unit: 'bottle', where: ['Liquor store', 'Costco', 'Warehouse'], unitCostRange: [12, 35], essential: false, buyAt: 'T-3d', note: '~1 bottle per 6–8 guests for a half-glass toast. Many full-service venues/caterers supply this — only buy if your bar is self-supplied.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['costhelper-champagne-2026', 'sparklingwine-band-2026'], lastVerified: '2026-08-15', claim: 'A self-supplied toast bottle runs $12-35: sparkling wine averages $15-25 (budget $10-15), Spanish cava ~$14, with true Champagne starting $30-40 and rising steeply.', sufficientWhen: 'Re-checked against retail sparkling/Champagne pricing. Excludes venue corkage and per-bottle corking fees, which are charged separately and can exceed the bottle.' } },
    { id: 'p_bar_alcohol', item: 'Reception alcohol (if self-supplied bar)', category: 'beverage', qtyPerGuest: 7, unit: 'drinks', where: ['Liquor store', 'Costco', 'Warehouse'], unitCostRange: [2, 6], essential: false, buyAt: 'T-3d', note: 'Only if you supply the bar. US norm ~1 drink/guest/hr (≈2 first hour, 1 each after) → ~7 drinks/guest over a 5h reception. Split ~50% beer/wine, ~30% spirits, ~20% non-alcoholic. Confirm corkage/licensing with the venue.' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['selfsupplied-bar-2026', 'costhelper-champagne-2026'], lastVerified: '2026-08-15', claim: 'Self-supplied reception alcohol costs $2-6 per drink, derived from a self-supply spend of $15-30 per person across the planning norm of ~5-7 drinks per guest; a venue open bar is $45-100 per person instead.', sufficientWhen: 'Re-checked against open-bar and self-supply cost guides. EXCLUDES corkage, which venues allowing BYO almost always charge ($1.50-3 per beer, $15-25 per bottle of wine or spirits) and which can exceed the alcohol itself.' } },
    { id: 'p_bar_alcohol_spirits', partOf: 'p_bar_alcohol', pricedWith: 'p_bar_alcohol', item: 'Liquor for the bar (about 30% of the drinks)', category: 'beverage', qtyPerGuest: 7, unit: 'drinks', where: ['Liquor store', 'Costco', 'Warehouse'], essential: true, buyAt: 'T-3d', whenChoice: { id: 'bar', in: ['Open bar (full)', 'Beer + wine + signature'] }, unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split out 12/1/2026 (owner: liquor with complete coverage) so the list names what the self-supplied bar buys. No price of its own: that line\'s cited band already covers it, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_bar_alcohol_mixers', partOf: 'p_bar_alcohol', pricedWith: 'p_bar_alcohol', item: 'Mixers for the bar (tonic, club soda, juice)', category: 'beverage', qtyPerGuest: 7, unit: 'drinks', where: ['Grocery', 'Costco', 'Warehouse'], essential: true, buyAt: 'T-3d', whenChoice: { id: 'bar', in: ['Open bar (full)', 'Beer + wine + signature'] }, unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split out 12/1/2026 (owner: liquor with complete coverage) so the list names what the self-supplied bar buys. No price of its own: that line\'s cited band already covers it, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_bar_alcohol_garnish', partOf: 'p_bar_alcohol', pricedWith: 'p_bar_alcohol', item: 'Garnish for the bar (limes and lemons)', category: 'beverage', qtyPerGuest: 7, unit: 'drinks', where: ['Grocery'], essential: true, buyAt: 'T-3d', whenChoice: { id: 'bar', in: ['Open bar (full)', 'Beer + wine + signature'] }, unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split out 12/1/2026 (owner: liquor with complete coverage) so the list names what the self-supplied bar buys. No price of its own: that line\'s cited band already covers it, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Tables + chairs', qtyPerGuest: 1, note: 'Blank-canvas venues bring everything; full-service venues usually include these.' },
    { item: 'Place settings (china, glassware, flatware, linens)', qtyPerGuest: 1, note: 'Plated dinner = multiple glasses/forks per guest; the caterer or rental house specs the count.' },
    { item: 'Tent + flooring (rain plan / outdoor)', qtyFlat: 1, note: 'The outdoor rain insurance — reserve early; same-week tent rentals are scarce and pricey.' },
    { item: 'Dance floor + lighting', qtyFlat: 1, note: 'Sized to ~40% of guests dancing at once; uplighting sets the room mood.' },
    { item: 'Restroom trailer + generator (raw venue)', qtyFlat: 1, note: 'Estate/backyard weddings with no facilities — easy to forget until the count is high.' },
  ],

  vendors: [
    { category: 'Venue', required: true, altToDIY: 'Private estate or family property (then you source everything a venue includes)', when: 'T-365d', costRange: [3000, 30000], costUnit: 'flat' },
    { category: 'Caterer', required: true, altToDIY: 'Restaurant drop-off + rented staff (rarely works at scale)', when: 'T-300d', costRange: [70, 250], costUnit: 'per guest', costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-wedding-catering-2026', 'catering-perperson-2026'], lastVerified: '2026-11-23', claim: 'Wedding catering per person, food only, 2026: plated dinner $70-120, all-inclusive venue package $100-200+, national average $80, San Francisco/Napa $150-275 (Paperlust); full-service $75-150 (The Catering Finder). This $70-250 a guest band runs from the plated floor to the top regional market.', sufficientWhen: 'A caterer\'s quote for this menu and headcount.' } },
    { category: 'Photographer', required: true, altToDIY: 'Talented friend (high regret risk — it\'s the lasting record)', when: 'T-300d', costRange: [2500, 8000], costUnit: 'flat' },
    { category: 'Videographer', required: false, altToDIY: 'Skip, or phone/guest footage', when: 'T-300d', costRange: [1500, 6000], costUnit: 'flat' },
    { category: 'Wedding planner / coordinator', required: false, altToDIY: 'Couple + family run it (high day-of load on the people meant to enjoy it)', when: 'T-300d', costRange: [1200, 12000], costUnit: 'flat' },
    { category: 'Florist', required: true, altToDIY: 'DIY/wholesale flowers (heavy day-before labor)', when: 'T-180d', costRange: [2000, 10000], costUnit: 'flat' },
    { category: 'Band or DJ', required: true, altToDIY: 'Curated playlist + rented PA (no one to read the room or run cues)', when: 'T-240d', costRange: [1200, 12000], costUnit: 'flat' },
    { category: 'Officiant', required: true, altToDIY: 'Ordained friend (still must meet local legal requirements)', when: 'T-300d', costRange: [300, 1200], costUnit: 'flat' },
    { category: 'Baker / cake', required: false, altToDIY: 'Grocery/warehouse cake or dessert table', when: 'T-180d', costRange: [4, 12], costUnit: 'per guest' },
    { category: 'Hair + makeup artist', required: false, altToDIY: 'DIY or salon appointment (no on-site touch-ups)', when: 'T-180d', costRange: [150, 500], costUnit: 'per person' },
    { category: 'Transportation (shuttle / limo)', required: false, altToDIY: 'Guests self-drive / rideshare', when: 'T-90d', costRange: [400, 2000], costUnit: 'flat' },
    { category: 'Rentals (tables, linens, tent, lighting)', required: false, altToDIY: 'Bundled into a full-service venue', when: 'T-180d', costRange: [2000, 15000], costUnit: 'flat' },
    { category: 'Stationery (invitations + day-of paper)', required: false, altToDIY: 'DIY templates + online printing', when: 'T-180d', costRange: [500, 3000], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_weather', target: 'rain', trigger: 'Outdoor ceremony/reception with no rain plan', severity: 'high', mitigation: 'Decide the rain plan at booking (tent on hold or indoor backup); make the call ~24–48h out and notify all vendors + guests.' },
    { id: 'r_count', target: 'vendors-tab', trigger: 'Final headcount wrong or late to the caterer', severity: 'high', mitigation: 'Lock RSVPs, chase non-responders, and give the caterer the FINAL count at 2 weeks out — most contracts bill off it and won\'t go down after.' },
    { id: 'r_vendor_payment', target: 'vendors-tab', trigger: 'Outstanding vendor balances on the day', severity: 'high', mitigation: 'Pay all final balances by 2 weeks out; pre-stage labeled tip envelopes and assign one person to hand them out so the couple never touches money.' },
    { id: 'r_gift_theft', target: 'vendors-tab', trigger: 'Gift table or card box walks off at a big reception', severity: 'medium', mitigation: 'The insurance-industry pattern (Markel/III): name one trusted gift attendant, use a locked card box, keep the table in a populated corner away from exits, and ship registry gifts home. Gifts are also an insurable rider on event policies.' },
    { id: 'r_vendor_noshow', target: 'vendors-tab', trigger: 'A key vendor cancels, is double-booked, or no-shows', severity: 'high', mitigation: 'Sign contracts (not verbal holds), confirm arrival times at a week out, keep a backup officiant/DJ contact, and verify vendor COI where the venue requires it.' },
    { id: 'r_timeline', target: 'timeline', trigger: `No ${SCHEDULE_WORD} / hair + makeup runs long`, severity: 'med', mitigation: 'Build an hour-by-hour timeline at 2 months out, pad hair/makeup (start early, ~45 min/face + bride buffer), and have the coordinator hold the schedule on the day.' },
    { id: 'r_seating', target: 'seating', trigger: 'Seating chart unresolved as RSVPs trickle in', severity: 'med', mitigation: 'Draft seating at 2 months out, finalize after the headcount lock, and proofread escort cards + signage against the final list.' },
    { id: 'r_permits', target: 'vendors-tab', trigger: 'Missing alcohol license, permits, or venue COI for an off-site bar', severity: 'med', mitigation: 'Confirm who holds the liquor license and any insurance/permits at booking; a self-supplied bar may need licensed bartenders + a permit.' },
  ],

  contingencies: [
    { id: 'c_rain', when: 'r_weather', plan: 'Trigger the pre-decided tent/indoor backup; reset ceremony chairs under cover; the coordinator notifies vendors + posts the change to guests the morning of.' },
    { id: 'c_count', when: 'r_count', plan: 'If late RSVPs land, give the caterer the highest defensible count by the deadline and add a handful of meals rather than risk a shortfall; never let the number drop below contract minimum.' },
    { id: 'c_vendor', when: 'r_vendor_noshow', plan: 'Coordinator works the backup list immediately; venue or planner network usually has a same-day officiant/DJ; reassign a non-critical vendor\'s role if needed to cover the gap.' },
    { id: 'c_timeline', when: 'r_timeline', plan: 'Coordinator compresses the cocktail hour or trims open-dancing buffer to reabsorb a late start; toasts and cake can flex by 10–15 min without guests noticing.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -5h', what: 'Party dressed and photographed getting ready; someone brings them food they can eat in a robe' },
      { when: 'T0 -4h', what: 'Ceremony chairs, aisle and arch set; sound check the officiant’s mic and the processional music' },
      { when: 'T0 -3h', what: 'Escort cards, seating chart, guest book and favours placed; the emergency kit staged where the party is' },
      { when: 'T0 -6h', what: 'Hair + makeup begins (start early; ~45 min/face + bride buffer); vendors load in; florist + rentals dress the room' },
      { when: 'T0 -2h', what: 'Final venue walk-through; place escort cards, favors, signage, guest book; sound check; first look + portraits' },
    ],
    program: [
      { when: 'T0', what: 'Doors: ushers seat guests, prelude music on, programs handed out' },
      { when: 'T0 +30m', what: 'Ceremony: processional, vows, rings, pronouncement, recessional' },
      { when: 'T0 +1h', what: 'Cocktail hour: couple and party take portraits while guests hit the bar' },
      { when: 'T0 +2h', what: 'Grand entrance and first dance; guests find their seats' },
      { when: 'T0 +2:15', what: 'Dinner service: blessing, then tables released to the buffet or plates out' },
      { when: 'T0 +3h', what: 'Toasts — brief each speaker to two minutes and hold the mic yourself' },
      { when: 'T0 +3:30', what: 'Cake cutting, then parent dances, then the floor opens' },
      { when: 'T0 +5h', what: 'Last dance and send-off; someone sober drives the couple' },
    ],
    cleanup: [
      { when: 'during', what: 'Coordinator distributes tip envelopes; collects gifts/cards to a secured spot; tracks rental counts' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: `A wedding is full-service and vendor-led, so most of the spend and intelligence is in the vendor team, not per-guest purchases — this playbook deliberately keeps \`purchases\` minimal (favors, welcome bags, emergency kit, signage, guest book, and self-supplied bar only) and puts the depth in decisions, the back-from-the-date timeline, vendors, and risks. The booking order (venue + date first, then the year-out vendors — photographer, caterer, planner, band — then design vendors at ~6 months) reflects widely-published wedding-planning practice: peak venues book 12–18 months out and top photographers/caterers/bands book ~a year out. The budget × guest-count gate, the 2 weeks out final-headcount + final-payment lock, ${THE_SCHEDULE} order (ceremony → cocktail → reception → toasts → first dance → cake → send-off), and the rain plan are standard planner discipline. Bar math uses common US norms: ~1 drink/guest/hr (about 2 the first hour, 1 each hour after), ~7 drinks/guest over a 5-hour reception, and ~1 bottle of champagne per 6–8 guests for a half-glass toast. Quantities are heuristics, not venue-specific; per-guest cost is a broad national range. Authored as synthesized trade practice and labeled accordingly until a foreground verification pass attaches citations. No fabricated sources.`,
    sources: [],
  },
};

export default wedding;
