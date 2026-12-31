// Conference / Summit — Event OS host playbook (data only).
//
// A multi-day professional conference / summit: vendor-heavy, multi-track,
// large general session + breakout tracks + an expo floor. Registered under
// the canonical 'Conference' type (corporate family). The host here is the
// MEETINGS-OPERATIONS lead (PCMA/MPI lens) running a producer-grade show, not
// a home host. The weight is in DECISIONS, a long MILESTONE runway (venue +
// date book a year+ out), a RICH vendor section (venue/AV/catering/registration/
// speakers), and RISKS (the keynote-stage failure is the worst outcome).
//
// F&B is via the venue/BEO (Banquet Event Order), so per-guest groceries are
// intentionally MINIMAL — only the things the host actually buys/prints
// (badges, lanyards, signage, swag, programs). Catering quantities live in
// vendors + schedules as BEO guidance (e.g. ~1 gal coffee/20 over a morning,
// refresh breaks every 90 min). Authored honestly and labeled `synthesized`
// (PCMA/MPI/BizBash trade consensus) until a verification pass attaches
// citations. ESM default export.
import { SCHEDULE_WORD, THE_SCHEDULE } from '../../scheduleWords';

const conference = {
  type: 'Conference',
  // A work event: nobody is asked to bring food or drinks (owner, 12/30/2026). Gear can still be.
  noFoodHandOff: true,
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'corporate',
  family: 'corporate',
  recordKind: 'client',
  version: '1.0.0',
  meta: {
    summary: `A multi-day professional conference / summit. Vendor-led: most spend is venue + AV/production + F&B (via BEOs). General session + breakout tracks + an expo floor, registration/check-in desk, badges/wayfinding, a hotel room block + shuttles, and a producer-grade ${SCHEDULE_WORD}. The playbook front-loads the venue + date (books a year+ out) and keynote-speaker acquisition, then drives the long runway down to show-call and rehearsal.`,
    typicalGuests: { low: 50, default: 200, high: 1000 },
    typicalDurationHours: 24,
    leadTimeDays: 180,
    hostDifficulty: 'high',
    perGuestCost: { low: 150, high: 800, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The keynote lands and the room is genuinely still — no phones, no side conversations.',
    'A speaker says the thing that shifts how someone thinks about their work.',
    'Two strangers meet in the hallway between sessions and end up starting something.',
    'The closing moment — people leave with more than they came with.',
  ],

  decisions: [
    { id: 'format', label: 'In-person, hybrid, or virtual?', options: ['In-person only', 'Hybrid (in-person + streamed)', 'Virtual only'], default: 'In-person only', defaultWhy: 'In-person only is the default: hybrid roughly doubles the AV and production line and reshapes registration and sponsor packages. Change it if reaching people who can\'t travel is part of the point.', when: 'T-180d', blocks: ['vendors', 'av_production', 'registration'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'The biggest scope lever: hybrid roughly doubles production and reshapes registration and sponsor packages, so it steers the whole budget.', tier: 'reasoned' }, why: 'The biggest scope lever: hybrid roughly doubles the AV and production line (capture, streaming, a virtual platform, remote moderation) and changes registration and sponsor packages.' },
    { id: 'tracks', label: 'Single-track or multi-track agenda?', options: ['Single track (one room)', 'Two tracks', 'Multi-track (3+ breakouts)'], default: 'Multi-track (3+ breakouts)', defaultWhy: 'Multi-track is the default: a general session, breakout tracks, and an expo floor. Change it to a single track if your program doesn\'t need the choice; each track dropped is a room, AV kit, and tech you don\'t pay for.', when: 'T-150d', blocks: ['agenda', 'venue_rooms', 'av_production'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Track count sets how many breakout rooms you contract and AV kits and techs you staff, multiplying the two most expensive lines.', tier: 'reasoned' }, why: 'Sets how many breakout rooms you contract, how many AV kits and techs you need, and the room-turnover plan; multi-track multiplies AV and signage.' },
    { id: 'ticketing', label: 'Ticketed (paid) or free registration?', options: ['Paid / ticketed', 'Free (sponsor-funded)', 'Invite-only / comped'], default: 'Paid / ticketed', when: 'T-150d', blocks: ['registration', 'budget_model'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'The revenue model sets the registration platform, the refund policy, and the no-show buffer — a business call only the organizer can make.', tier: 'reasoned' }, why: 'Sets the registration platform, payment/ticketing flow, refund policy, and the no-show buffer you build into the F&B guarantee.' },
    { id: 'sponsor_model', ask: 'Tiered sponsorships, an expo floor, both, or neither?', label: 'Sponsor / exhibitor model', options: ['Tiered sponsorships (Gold/Silver/Bronze)', 'Expo booths only', 'Sponsorships + expo floor', 'No sponsors'], default: 'Sponsorships + expo floor', when: 'T-150d', blocks: ['expo_floor', 'budget_model', 'signage'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Sponsorship is usually the largest revenue line, so the tiers and expo plan shape the budget and the floor; the org owns that strategy.', tier: 'reasoned' }, why: 'Often a conference\'s largest revenue line. It sets the prospectus, expo floor plan, booth inventory, and what each tier gets (logo placement, stage time, badge scans).' },
    { id: 'room_block', ask: 'One hotel block with shuttles, several, or none at all?', label: 'Hotel room block + shuttle plan', options: ['Headquarter hotel block + shuttles', 'Multiple hotel blocks', 'Venue-attached hotel (no shuttle)', 'No block (attendees self-book)'], default: 'Headquarter hotel block + shuttles', when: 'T-150d', blocks: ['transport', 'attrition_clause'], dependsOn: ['format'], weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'A room block carries an attrition clause that bills unsold rooms back to you, so it is a real financial commitment, not just a convenience.', tier: 'reasoned' }, why: 'A room block carries an attrition clause: unsold rooms can bill back to you. It also sets shuttle timing and your contract\'s comp-room math.' },
  ],

  milestones: [
    { id: 'conf_venue', name: 'Book venue + lock dates (RFP, site visit, contract)', facts: ['venue-set'], offsetDays: 180, owner: 'host', category: 'planning', risk: { ifDelayed: 'Preferred dates/venue gone; forced into worse space, higher rate, or a city move', severity: 'high' } },
    { id: 'conf_budget_theme', name: 'Set budget, theme, and program framework', facts: ['budget-set'], offsetDays: 165, owner: 'host', dependsOn: ['conf_venue'], category: 'planning', risk: { ifDelayed: 'Sponsor prospectus + speaker outreach stall waiting on the theme', severity: 'med' } },
    { id: 'conf_keynotes', name: 'Secure keynote / general-session speakers', offsetDays: 150, owner: 'host', dependsOn: ['conf_budget_theme'], category: 'program', risk: { ifDelayed: 'Top-tier keynotes book out months ahead; you lose the marquee name that sells tickets', severity: 'high' } },
    { id: 'conf_sponsors', name: 'Launch sponsor/exhibitor prospectus + sales', offsetDays: 150, owner: 'host', dependsOn: ['conf_budget_theme'], category: 'sponsorship', risk: { ifDelayed: 'Sponsor revenue (often the biggest line) comes in short; budget gap', severity: 'high' } },
    { id: 'conf_registration', name: 'Stand up registration platform + open ticket sales', offsetDays: 120, owner: 'host', dependsOn: ['conf_budget_theme'], category: 'registration', risk: { ifDelayed: 'Late open compresses the sales window; early-bird momentum lost', severity: 'high' } },
    { id: 'conf_agenda', name: 'Build agenda + breakout tracks; recruit session speakers', offsetDays: 120, owner: 'host', dependsOn: ['conf_keynotes'], category: 'program', risk: { ifDelayed: 'Marketing has nothing concrete to sell; track rooms can\'t be set', severity: 'med' } },
    { id: 'conf_av', name: 'Contract AV / production partner; design stage + room sets', offsetDays: 90, owner: 'producer', dependsOn: ['conf_venue', 'conf_tracks'], category: 'production', risk: { ifDelayed: 'Best AV crews booked; rushed stage design; weak general-session experience', severity: 'high' } },
    { id: 'conf_roomblock', name: 'Confirm hotel room block + shuttle contract', offsetDays: 90, owner: 'host', dependsOn: ['conf_venue'], category: 'logistics', risk: { ifDelayed: 'Block sells out or attrition terms unmanaged; attendees stranded for rooms', severity: 'med' } },
    { id: 'conf_marketing', name: 'Marketing push + speaker promotion + early-bird deadline', offsetDays: 60, owner: 'host', dependsOn: ['conf_agenda', 'conf_registration'], category: 'marketing', risk: { ifDelayed: 'Registration curve flat; revenue + headcount fall short', severity: 'high' } },
    { id: 'conf_beo', name: 'Finalize F&B / BEOs (breaks, lunches, reception)', offsetDays: 45, owner: 'host', dependsOn: ['conf_venue', 'conf_registration'], category: 'catering', risk: { ifDelayed: 'Menu/room sets locked late; venue can\'t guarantee headcount pricing', severity: 'med' } },
    { id: 'conf_print', name: 'Order badges, lanyards, signage, swag, printed programs', offsetDays: 30, owner: 'host', dependsOn: ['conf_agenda', 'conf_sponsors'], category: 'production', risk: { ifDelayed: 'Print lead times missed; no badges/signage at the door', severity: 'high' } },
    { id: 'conf_app_comms', name: 'Launch attendee app + know-before-you-go comms', offsetDays: 14, owner: 'host', dependsOn: ['conf_agenda'], category: 'comms', risk: { ifDelayed: 'Attendees arrive without schedule/wayfinding; help desk swamped', severity: 'med' } },
    { id: 'conf_guarantee', name: 'Submit final headcount guarantee to venue/caterer', offsetDays: 7, owner: 'host', dependsOn: ['conf_beo', 'conf_registration'], category: 'catering', risk: { ifDelayed: 'You pay on a wrong number — over-cater (waste) or under-cater (shortfall)', severity: 'high' } },
    { id: 'conf_rehearsal', name: 'Speaker rehearsals + full tech check / dry run on stage', offsetDays: 1, owner: 'producer', dependsOn: ['conf_av', 'conf_print'], category: 'production', risk: { ifDelayed: 'Cues unrehearsed; the general-session/keynote failure mode goes uncaught', severity: 'high' } },
    { id: 'event', name: `Conference days (show-call ${THE_SCHEDULE})`, offsetDays: 0, owner: 'producer', dependsOn: ['conf_rehearsal', 'conf_guarantee', 'conf_app_comms'], category: 'event', risk: { ifDelayed: 'n/a', severity: 'low' } },
  ],

  tasks: [
    { id: 't_rfp', target: 'vendors', facts: [], milestoneId: 'conf_venue', phase: 'planning', label: 'Issue venue RFP, run site visits, negotiate + sign contract (watch attrition + F&B minimums)', when: 'T-180d', tooLate: 'Call venues that can take you this week; there is no time for a formal request for proposals' },
    { id: 't_keynote', target: 'vendors', facts: [], milestoneId: 'conf_keynotes', phase: 'program', label: 'Shortlist + contract keynotes via bureau/direct; lock fees, travel, AV rider', when: 'T-150d' },
    { id: 't_prospectus', target: 'sponsors', facts: [], milestoneId: 'conf_sponsors', phase: 'sponsorship', label: 'Build tiered prospectus + expo floor plan; open sponsor/exhibitor sales', when: 'T-150d' },
    { id: 't_reg_open', target: 'money', facts: [], milestoneId: 'conf_registration', phase: 'registration', label: 'Configure registration platform, ticket types, payment + refund policy; open early-bird', when: 'T-120d' },
    { id: 't_tracks', target: 'build-day', facts: [], milestoneId: 'conf_agenda', phase: 'program', label: 'Build multi-track agenda; recruit session speakers; assign rooms + room sets', when: 'T-120d' },
    { id: 't_av_design', target: 'vendors', facts: [], milestoneId: 'conf_av', phase: 'production', label: 'Contract AV/production; design general-session stage, screens, and per-track kits', when: 'T-90d' },
    { id: 't_beo', target: 'spread', facts: [], milestoneId: 'conf_beo', phase: 'catering', label: 'Finalize BEOs: breaks (coffee/tea refresh every ~90 min), plated/buffet lunches, reception bar', when: 'T-45d' },
    { id: 't_print_order', target: 'list', facts: [], milestoneId: 'conf_print', phase: 'production', label: 'Order badges + lanyards, directional + wayfinding signage, sponsor signage, swag, programs', when: 'T-30d' },
    { id: 't_app', target: 'build-day', facts: [], milestoneId: 'conf_app_comms', phase: 'comms', label: 'Publish attendee app/agenda; send know-before-you-go (parking, check-in, wifi, map)', when: 'T-14d' },
    { id: 't_guarantee', target: 'guests', facts: [], milestoneId: 'conf_guarantee', phase: 'catering', label: 'Lock final headcount guarantee + set counts per room/function to the venue', when: 'T-7d' },
    { id: 't_rehearse', target: 'vendors', facts: [], milestoneId: 'conf_rehearsal', phase: 'production', label: 'Walk every speaker on stage; mic/slide/clicker check; producer dry-runs the show cues', when: 'T-1d' },
    { id: 't_showcall', target: 'day', facts: [], milestoneId: 'event', phase: 'event', label: 'Open registration desk; show-call general session; manage track turnovers, breaks, expo, reception', when: 'T0' },
    { id: 't_survey', target: 'vendors', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Send post-event survey; reconcile vendor invoices + sponsor deliverables; debrief', when: 'T0 +2d' },
  ],

  purchases: [
    { id: 'p_badges', item: 'Attendee badges', category: 'logistics', qtyPerGuest: 1, unit: 'badge', where: ['Registration vendor', 'Print shop', 'Amazon'], unitCostRange: [1.5, 5], essential: true, buyAt: 'T-3d', note: 'Order ~10% over final count for walk-ins, reprints, staff, and VIP/speaker ribbons.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['badges-print-2026', 'lanyards-retail-2026'], lastVerified: '2026-08-18', claim: 'Per-badge cost including the lanyard. Badges: printed cardboard from $2.19 each; plastic ID name badges $4.37 each at 25-74 quantity; bulk packages from $10.25 per 25, about $0.41 a badge. Lanyards: $0.21 each blank in bulk, about $0.99 added to a badge order. A conference-scale order of cardboard badges plus bulk lanyards lands mid-band; a small order of plastic badges with printed lanyards reaches the ceiling.', sufficientWhen: 'A per-badge quote at the actual attendee count, plus a lanyard unit price, confirm where in the band an order lands.' }, },
    { id: 'p_badges_lanyards', partOf: 'p_badges', pricedWith: 'p_badges', item: 'Lanyards', category: 'logistics', qtyPerGuest: 1, unit: 'badge', where: ['Registration vendor', 'Print shop', 'Amazon'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the attendee badges line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_signage', item: 'Directional signage (foam board, banners, room cards)', category: 'decor', qtyFlat: 1, unit: 'sign package', where: ['Sign/print shop'], unitCostRange: [350, 2720], essential: true, buyAt: 'T-3d', note: 'Scales with venue size + track count: arrivals, registration, each breakout room, expo, restrooms.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'partial', sources: ['signage-print-2026', 'banner-retail-2026'], lastVerified: '2026-11-23', claim: "An estimate built from cited unit prices, not a quoted package. The counts are our assumption, read from this line's note (arrivals, registration, each breakout room, expo, restrooms): a single-track conference 10 foam boards at 18x24in, 1 vinyl banner and 1 large-format board; a multi-track one 24 boards, 4 banners and 3 large-format boards. Unit prices (signage-print-2026): an 18x24in foam board $15-30, a vinyl banner $50-200, a large-format board (4x8ft foam or 8x10ft vinyl) $150-400. Low: 10 x $15 + 1 x $50 + 1 x $150 = $350. High: 24 x $30 + 4 x $200 + 3 x $400 = $2,720. A party-store banner (banner-retail-2026, $1.25-25.99 generic) is the floor for a non-printed sign and is not used in the sum. Foam board is indoor only (UV yellows it in 3-6 months). Was $800-4,000 marked cited from single-sign prices multiplied up with no stated counts (owner ruling 11/23/2026).", sufficientWhen: 'A printer quote for the actual sign count and sizes replaces the assumed counts.' }, },
    { id: 'p_signage_wayfinding', partOf: 'p_signage', pricedWith: 'p_signage', item: 'Wayfinding signage', category: 'decor', qtyFlat: 1, unit: 'sign package', where: ['Sign/print shop'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the directional signage line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_programs', item: 'Printed programs / pocket agenda', category: 'logistics', qtyPerGuest: 1, unit: 'program', where: ['Print shop'], unitCostRange: [1, 4], essential: false, buyAt: 'T-3d', note: 'Often replaced by the attendee app; print a short pocket card or signage if going app-only.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['print-booklets-2026', 'print-binding-dividers-2026'], lastVerified: '2026-08-18', claim: 'Printed programs per program, from a published price list. A half-page 5.5x8.5in 8-page booklet is $227 for 50 ($4.54 each), $252 for 100 ($2.52), $356 for 200 ($1.78) and $451 for 250 ($1.80); a full-page 8.5x11in runs $4.82 at 50 down to $2.13 at 250. Quantity is the whole band - a 50-copy run costs more than twice per piece what a 200-copy run does, so a small conference sits at the ceiling and a large one at the floor.', sufficientWhen: 'A booklet quote at the actual attendee count and page count confirms where in the band it lands.' }, },
    { id: 'p_swag', item: 'Swag bags + contents (notebook, pen, water bottle)', category: 'logistics', qtyPerGuest: 1, unit: 'bag', where: ['Promo vendor', 'Sponsor-supplied'], unitCostRange: [5, 25], essential: false, buyAt: 'T-3d', note: 'Frequently sponsor-funded or sponsor-branded; confirm who pays + who fills the bags.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['swagbags-blank-2026', 'promo-notebooks-2026', 'waterbottles-blank-2026', 'meetingsupplies-quill-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced components. Bag: a blank non-woven drawstring is $1.10-2.18, cotton canvas $2.18-3.78. Notebook: custom-printed $3.21-5.86 a unit depending on quantity, plus a $40 per-color setup charge spread across the run; a blank retail notebook is $1.61-4.49. Pen: $0.10-0.19 in bulk. Water bottle: blank plastic $2.84-3.61, custom-printed $0.79-3.45 at high minimums. Summed, a modest bag lands near this band\'s floor and a printed-notebook-plus-bottle bag near its ceiling.', sufficientWhen: 'A quote for the actual attendee count covering bag, notebook, pen and bottle, with setup stated separately, confirms the band.' }, },
    { id: 'p_reg_supplies', item: 'Registration desk kit (printers, scanners, badge stock, signage, supplies)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Registration vendor', 'Office supply'], unitCostRange: [300, 1500], essential: true, buyAt: 'T-1d', note: 'On-site badge printing, scanners, power strips, extension cords, gaff tape, sharpies, scissors.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['registration-purchase-2026', 'registration-rental-2026'], lastVerified: '2026-08-18', claim: 'A registration desk kit, and the band spans buy versus rent. Purchase: a badge printer is $711.43-967.65 and a scanner with stand $208.40-209.00, so buying outright starts near $920. Rental: printers are $50-200 a day, a printer-plus-compute-plus-scanner bundle about $410 an event, and packages start at $600, with delivery and collection $250 each per kiosk. Consumables are separate: badge stock $199 per 500, ink about $120. Evidence caveat: the printer figures come from two resellers quoting identical prices - one price level confirmed twice.', sufficientWhen: 'A rental quote for the actual event length against a purchase quote for the same equipment confirms which side of the band applies.' }, },
    { id: 'p_water_stage', item: 'Speaker/stage hospitality (bottled water, throat lozenges, stage snacks)', category: 'beverage', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Venue F&B'], unitCostRange: [40, 150], essential: false, buyAt: 'T-1d', note: 'Green-room + stage water for speakers; most attendee F&B is on the BEO, not bought.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['firstaid-consumables-2026', 'bottledwater-case-2026', 'chips-retail-2026', 'walmart-water-2026', 'dollargeneral-dasani-2026'], lastVerified: '2026-08-18', claim: 'Stage and speaker hospitality per kit. Throat lozenges: $5.19-8.99 for a 50-count box and $8.29-14.99 for 125. Bottled water: $0.12-0.24 a bottle in a 24- or 40-pack. Stage snacks price with the retail snack tier. Provisioning a green room for a multi-day event across several speakers is what carries this band above the individual figures - it is a quantity, not a premium. Water prices read 12/30/2026; the other figures here were not re-read.', sufficientWhen: 'A green-room provisioning list at the actual speaker count and day count, summed, confirms the band.' }, },
    { id: 'p_signage_blanks', item: 'Blank tent cards, name plates, easels, table numbers', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Office supply', 'Party store'], unitCostRange: [50, 250], essential: false, buyAt: 'T-1d', note: 'Head-table / panel name tents and breakout room reserved-seat cards.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['tablenumbers-holders-2026', 'print-booklets-2026', 'signage-print-2026'], lastVerified: '2026-08-18', claim: 'A sum of separately-priced desk and table items. Table numbers: plastic sets $1.99-5.49 for 1-25, $7.99-14.35 for 1-100 (about $0.08-0.22 a number); stainless tents an order of magnitude higher at $42.99-89.45 a set. Badge holders $0.295-0.75 each at 50 a pack. Easels about $7.50 each in a 12-pack. Blank tent cards price with the print tier. A conference-scale set of all four brackets this band; choosing stainless tents pushes it to the ceiling.', sufficientWhen: 'Prices for the actual counts of numbers, holders and easels, summed, confirm the band.' }, },
  ],

  rentalsGap: [
    { item: 'General-session staging + lectern', qtyFlat: 1, note: 'Stage deck, riser, lectern, confidence monitor — usually on the AV/production contract.' },
    { item: 'Breakout room AV kits (projector/screen, mics, switcher)', qtyPerGuest: 0.005, note: 'Roughly one kit per breakout room; multiply by track/room count, not headcount.' },
    { item: 'Pipe-and-drape + expo booths', qtyFlat: 1, note: 'Booth inventory + drape for the expo floor; sized to sponsor/exhibitor count.' },
    { item: 'Registration counters + back-wall signage', qtyFlat: 1, note: 'Counters scale with peak arrival rate — plan ~1 check-in line per 150 attendees.' },
  ],

  vendors: [
    { category: 'Venue / convention center', required: true, altToDIY: 'No DIY — the venue is the show; book first, a year+ out', when: 'T-180d', costRange: [20000, 500000], costUnit: 'flat' },
    { category: 'AV / production (stage, screens, audio, lighting, show-calling)', required: true, altToDIY: 'House AV for tiny single-track only; a real general session needs a production partner', when: 'T-90d', costRange: [15000, 300000], costUnit: 'flat' },
    { category: 'Catering / F&B (via venue BEOs — breaks, lunches, reception)', required: true, altToDIY: 'Almost always the in-house/exclusive caterer; outside catering is usually contractually barred', when: 'T-45d', costRange: [60, 250], costUnit: 'per guest' },
    { category: 'Registration / ticketing platform (+ on-site check-in, badge print)', required: true, altToDIY: 'A spreadsheet + manual badges only works under ~75 people', when: 'T-120d', costRange: [2000, 40000], costUnit: 'flat' },
    { category: 'Keynote / featured speakers (fees + travel + AV rider)', required: true, altToDIY: 'Internal/volunteer speakers cut fees but lose the marquee draw', when: 'T-150d', costRange: [5000, 100000], costUnit: 'flat' },
    { category: 'Photographer / videographer (+ session capture for hybrid)', required: false, altToDIY: 'Staff phones for socials; hire for usable keynote + sponsor assets', when: 'T-60d', costRange: [1500, 15000], costUnit: 'flat' },
    { category: 'Security / event staffing (door, bag check, overnight, medical)', required: true, altToDIY: 'Small events lean on venue security; larger need contracted guards + medic', when: 'T-45d', costRange: [2000, 30000], costUnit: 'flat' },
    { category: 'Decorator / staging / scenic + signage production', required: false, altToDIY: 'Skip scenic for utilitarian events; needed for branded general-session look', when: 'T-60d', costRange: [3000, 50000], costUnit: 'flat' },
    { category: 'Transport / shuttles (airport + hotel-to-venue)', required: false, altToDIY: 'Skip if the venue has an attached/walkable hotel; required for spread-out blocks', when: 'T-90d', costRange: [2000, 25000], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_keynote_fail', target: 'vendors-tab', trigger: 'General-session / keynote AV failure (audio drops, screens dark, no playback) in front of the full room', severity: 'high', mitigation: 'Contract a real production partner; full tech rehearsal the day before; redundant audio + backup laptop/clicker; a show-caller on comms; backup speaker content offline.' },
    { id: 'r_speaker_drop', target: 'vendors-tab', trigger: 'A keynote or major speaker cancels close to the date', severity: 'high', mitigation: 'Signed contracts with cancellation terms; keep a warm backup/moderator; build a panel or pre-recorded fallback for the slot.' },
    { id: 'r_reg_short', target: 'rain', trigger: 'Registration / sponsor revenue tracking well below target', severity: 'high', mitigation: 'Open early-bird at 4 months out; weekly pacing against goal; reforecast budget at 2 months out; trim scope (rooms, scenic, catering tier) if short.' },
    { id: 'r_attrition', target: 'stay', trigger: 'Hotel room block under-fills and attrition clause bills back', severity: 'med', mitigation: 'Right-size the block; negotiate a generous attrition % + cutoff; promote the block in every comm; release unsold rooms before the penalty date.' },
    { id: 'r_count_wrong', target: 'guests', trigger: 'Final F&B guarantee submitted on a wrong/stale number', severity: 'high', mitigation: 'Reconcile registration vs. guarantee at a week out; build a no-show buffer; know the venue\'s overset % so you can flex up day-of.' },
    { id: 'r_safety', target: 'seating', trigger: 'Medical, security, or evacuation incident with no plan', severity: 'high', mitigation: 'Written emergency + evac plan with venue; on-site medic/first aid; security staffing; accessibility (ADA seating, captioning, ramps) confirmed pre-show.' },
    { id: 'r_print_late', target: 'none', trigger: 'Badges / signage miss their print lead time', severity: 'med', mitigation: 'Order at 30 days out; keep on-site badge printing as the fallback; finalize the sign list against the room/track map early.' },
  ],

  contingencies: [
    { id: 'c_keynote_fail', when: 'r_keynote_fail', plan: 'Cut to redundant audio + backup laptop; show-caller fills with the producer\'s offline deck; if total failure, hold the room with the emcee and reset during a moved-up break.' },
    { id: 'c_speaker_drop', when: 'r_speaker_drop', plan: 'Promote the backup/moderator into the slot, convert to a panel, or run pre-recorded content; update the app/agenda push immediately.' },
    { id: 'c_reg_short', when: 'r_reg_short', plan: 'Trigger a flash promo + targeted outreach; reforecast budget; downgrade the catering tier and release contracted rooms/scenic to protect margin.' },
    { id: 'c_count_wrong', when: 'r_count_wrong', plan: 'Work the venue overset buffer for day-of flex-up; for over-count, redirect surplus break F&B to the next function rather than re-ordering.' },
    { id: 'c_safety', when: 'r_safety', plan: 'Execute the venue emergency plan; medic + security to the incident; the show-caller pauses/holds the room and communicates via app + PA.' },
  ],

  schedules: {
    preparation: [
    ],
    setup: [
      { when: 'T0 -6h', what: 'Registration desk built: badges alphabetised, signage placed, wifi card at every seat' },
      { when: 'T0 -5h', what: 'AV check in every room — mic, slides, dial-in, and the recording' },
      { when: 'T0 -4h', what: 'Walk every track room: seating set, water out, room monitors briefed' },
      { when: 'T0 -3h', what: 'Catering confirms delivery windows; dietary tables labeled' },
      { when: 'T0 -2h', what: 'Open registration/check-in desk; sound check; verify break stations + first F&B; brief staff + volunteers' },
    ],
    program: [
      { when: 'T0 +10m', what: 'Registration and badge pickup opens; coffee out' },
      { when: 'T0 +1h', what: 'General session: welcome, then the opening keynote' },
      { when: 'T0 +2:30', what: 'First tracks — room monitors on their doors' },
      { when: 'T0 +4h', what: 'Meal break; sponsors visible, dietary tables clearly marked' },
      { when: 'T0 +5h', what: 'Next tracks' },
      { when: 'T0 +7h', what: 'Closing session and the thanks' },
      { when: 'T0 +8h', what: 'Reception, and collect the feedback before people scatter' },
    ],
    cleanup: [
      { when: 'during', what: `Run ${THE_SCHEDULE}: show-call general session, manage track turnovers, breaks, expo, and reception each day` },
      { when: 'End', what: 'Tear down AV + expo; return rentals; collect lost-and-found; reconcile on-site badge/registration data' },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'This is a vendor-led event: the overwhelming majority of spend is venue + AV/production + F&B (via BEOs), so per-guest groceries are intentionally minimal and limited to what the host actually buys/prints (badges, lanyards, signage, swag, programs). The runway, ratios, and sequencing reflect PCMA/MPI meetings-operations consensus and BizBash-style trade practice: venue + dates book a year+ out (modeled here at a ~180-day default lead), keynotes book early, registration opens with early-bird at ~4 months out, BEOs finalize ~45 days out with the final headcount guarantee at ~a week out, and break F&B plans around ~1 gallon of coffee per ~20 attendees over a morning with refreshes roughly every 90 minutes. The worst failure mode is a general-session/keynote AV failure, which a real production partner plus a the day before full tech rehearsal exists to prevent. Authored as established-consensus / trade-heuristic and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources.',
    sources: [],
  },
};

export default conference;
