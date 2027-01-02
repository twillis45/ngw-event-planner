// Birthday Party — Event OS host playbook (Sprint 55D, data only).
//
// A host-run birthday at home / a backyard / a rented party room. Front-loads
// the theme + headcount decisions, then a realistic day-of setup → party →
// reset. Quantities are common US host/party rules of thumb (see `knowledge`),
// authored honestly as established-consensus / trade-heuristic and labeled
// `synthesized` until a foreground verification pass attaches citations.
// ESM default export — no CJS in src/ (prod-bundle-safe).
//
// AGE BANDS (owner approved 12/10/2026). One decision, `age_band`, says who the
// party is for, and the rows that only fit some of them carry a `whenChoice` on
// it. Every row an age band adds or changes carries `sources`: ids that resolve
// in the grounding registry (lib/knowledge/groundingSources). A band's row that
// no registered source supports is NOT here: see the UNSOURCED list at the end
// of this comment.
//
// The default band is the adult milestone, so a plan nobody has touched reads
// as it did before the bands (beer and wine, a three-hour party).
//
// OVERLAP WITH SWEET 16. A `Sweet 16` type has its own playbook. The teen band
// here keeps to what any teen birthday needs (the adult ratio, the rules, the
// guest list, no drinking, the host's liability). The Sweet 16 lead times
// (venue 6-8 months, invitations 4-6 weeks to 3 months) are venue-hosted Sweet
// 16 figures that disagree with each other and belong to that playbook.
//
// UNSOURCED, so left out: a teen's invitation and cake lead for a party at
// home; the age a parent stays or drops off by; an adult-to-child ratio below
// the teen years; a guest-count rule past "age plus one"; gift norms for any
// band; who chooses a teen's guest list; a lead time for a 21st; a party
// length for 70 and older; a choking or swallowing item for older adults;
// a per-person cost for any band; an adult guest cap for a first birthday.
//
// ONE FIXED INVITATION LEAD STAYS (T-18d). It sits inside the casual 2-4 weeks
// (paperlesspost-invites) and about three weeks for a first birthday
// (evite-1st-birthday), and about three days under the 3-4 weeks Vistaprint
// gives a local party (vistaprint-bday-guide-2026). It was not moved: that
// would move every Birthday plan already made.

import { ALLERGY_OPTIONS } from '../../dietOptions';
import { barSpiritsLines } from '../barSpirits';
import { putAwayStep, PUT_AWAY_AT } from '../sharedSafety';

// The six answers to "Who is the party for?" Exact strings: gates compare them.
const FIRST = 'A first birthday';
const CHILD = 'A child, 2 to 12';
const TEEN = 'A teen';
// 18 to 20 (owner 12/10/2026): an adult, so none of the teen supervision rows, who
// does not drink, so no drinks call and no liquor lines. It is in ADULTS (the
// adult rows that are not about drink) and not in GROWN (the rows that are).
const DRY = 'Turning 18 to 20';
const TWENTY_FIRST = 'A 21st birthday';
const MILESTONE = 'An adult milestone (30, 40, 50, 60)';
const OLDER = 'Someone 70 or older';
const LITTLE = [FIRST, CHILD];
const MINORS = [FIRST, CHILD, TEEN];
const GROWN = [TWENTY_FIRST, MILESTONE, OLDER];
const ADULTS = [DRY, ...GROWN];
const band = (...answers) => ({ id: 'age_band', in: answers.flat() });
const SURPRISE = 'A surprise party';
const NOT_SURPRISE = 'Not a surprise';
const surprised = [band(ADULTS), { id: 'surprise', in: [SURPRISE] }];

const birthday = {
  type: 'Birthday',
  // The meatless main when any guest is vegan, declared free of every animal product.
  vegMainVegan: 'Black bean & roasted veggie burrito bowl tray',
  // What the time she types means (lib/eventAnchor, cause 5): when guests arrive.
  timeAnchor: { means: 'arrival' },
  solveFamily: 'birthday',
  family: 'host_driven',
  recordKind: 'event',
  version: '1.3.0',

  // The engine owns the cook question; this says only which answer means
  // THIS host is the one cooking. See playbooks/cookLever.js.
  cookLever: { decision: 'food_style', hostCooks: ['Cook/grill yourself'], kind: 'indoor' },
  meta: {
    summary: 'A host-run birthday party (kid or adult) at home, a backyard, or a small rented room. The host is planner, caterer, and cleanup — so the playbook front-loads theme/headcount and back-loads a tight setup + reset.',
    typicalGuests: { low: 12, default: 20, high: 40 },
    typicalDurationHours: 3,
    leadTimeDays: 21,
    hostDifficulty: 'moderate',
    perGuestCost: { low: 15, high: 60, currency: 'USD' },
    scaleBy: 'guestCount',
  },

  heartMoments: [
    'The song starts and everyone turns to them at once.',
    'The candles are lit and the room goes quiet before the song.',
    'The toast from their best friend — the one they didn\'t expect.',
    'The moment they realize this many people came just for them.',
    'They blow out the candles and look genuinely surprised it all came together.',
  ],

  decisions: [
    // WHO THE PARTY IS FOR. Everything the bands change hangs on this answer, so
    // it is asked first. A first-birthday, child or teen answer takes the drinks
    // call and the liquor lines off the plan (costViaLines: the cost moves by
    // which lines appear). The host's own sentence answers it when it names an age
    // ("Mom's 80th birthday", lib/heardFacts.ageBandPickFor).
    { id: 'age_band', ask: 'Who is the party for?', label: 'Who is the party for?', options: [FIRST, CHILD, TEEN, DRY, TWENTY_FIRST, MILESTONE, OLDER], adultAnswers: ADULTS, default: MILESTONE, defaultWhy: 'An adult milestone is the default, so a plan you have not changed reads as it did before: beer and wine, and a party of about three hours. Pick the guest of honor\'s age and the plan follows it: a first birthday, a child, a teen or someone turning 18 to 20 drops the drinks call and the liquor lines, a first birthday or a toddler shortens the day, and 70 or older adds access and hearing steps.', when: 'T-21d', blocks: ['logistics'], costViaLines: true, weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Only you know who the party is for, and it decides how long the day runs, what is safe to serve, who needs watching and whether anyone pours a drink.', tier: 'reasoned' }, why: 'The guest of honor\'s age changes more than the cake: how long the party runs, what is safe to put on the table, who needs watching, and whether anyone pours a drink. Each row it adds names its source.' },
    { id: 'theme', noteOnly: true, label: 'Pick a theme / vibe (or "no theme")', ask: 'Is there a theme, or keep it casual?', options: ['Kids character/theme', 'Milestone (decade) theme', 'Cocktail / grown-up', 'Casual / no theme'], default: 'Casual / no theme', defaultWhy: 'No theme is the default: a theme makes the decor, cake, and invites match, and a birthday doesn\'t need that. Change it if the guest of honor is a kid with a favorite character, or it\'s a milestone you want the room to show.', when: 'T-21d', blocks: ['decor', 'cake', 'favors'], weight: 'low', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Theme only steers the look of decor, cake, and invites: cosmetic, cheap, and swappable.', tier: 'reasoned' }, why: 'Theme drives decor, cake design, favors, and invite look. Decide first so the rest is coherent.' },
    { id: 'headcount', ask: 'How many are coming, and how many of them are kids?', label: 'Confirm guest count (and kids vs adults)', options: [], default: null, when: 'T-7d', timingProvenance: { tier: 'researched', verificationStatus: 'researched', sources: ['theknot-headcount', 'paperlesspost-invites'], claim: 'Caterers and venues need a final headcount 7-14 days before the event (The Knot); RSVP 1-4 weeks before (Paperless Post).', rationale: 'Locking the count at 7 days is the latest day both sources allow, so the food and tableware orders can still be placed.' }, blocks: ['food', 'cake', 'tableware'], weight: 'high', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Every food, cake, and tableware amount scales off the count, and only you know who is really coming.', tier: 'reasoned' }, why: 'Every food/cake/tableware quantity scales from this. Kids vs adults changes food and drink mix. Vistaprint sets the RSVP deadline about two weeks before the party, after checking the caterer\'s headcount deadline.' },
    { id: 'food_style', ask: 'Cook it yourself, order trays, cater it, or potluck?', label: 'Food style', options: ['Cook/grill yourself', 'Order pizza/trays', 'Drop-off catering', 'Potluck'], default: 'Order pizza/trays', defaultWhy: 'Ordering pizza or trays is the default: it takes the riskiest part, day-of cooking, off you, and you can change it until you order. Change it if the party is small enough to cook for, or a potluck keeps it in budget.', when: 'T-10d', blocks: ['food', 'vendors'], costViaApproach: true, weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'can-derive', priorityBasis: { rationale: 'Food is the biggest effort-and-cost lever, and it can change right up until you order.', tier: 'reasoned' }, why: 'The biggest effort/cost lever. Trays or drop-off removes the riskiest day-of cooking.' },
    { id: 'alcohol', drinksCall: true, guestsBring: { option: 'BYOB', ownDrinks: true }, whenChoice: band(GROWN), ask: 'Beer and wine, a full bar, BYOB — or no alcohol?', label: 'Alcohol? (adult parties)', options: ['No alcohol', 'Beer + wine', 'Full bar / signature drink', 'BYOB'], default: 'Beer + wine', defaultWhy: 'Beer and wine is the default (owner, 11/21/2026): most adult birthdays pour something, so the budget plans for it. Change it to No alcohol for a dry crowd, and the drinks come off the budget. It is only asked when the guest of honor is 21 or older.', when: 'T-10d', blocks: ['beverage_purchases'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'Whether to pour turns on a kid-or-adult crowd and who drives home; the drinks are cheap to adjust at the store.', tier: 'reasoned' }, why: 'Drives beverage spend, glassware, and whether anyone needs a ride home. For the amount: Vistaprint budgets two drinks a person the first hour and one for each hour after, nonalcoholic drinks included; The Bash says three to four alcoholic drinks an adult over a two- to three-hour party. They differ, so the plan buys three a guest, the low end of The Bash\'s range and under Vistaprint\'s four over three hours.', sources: ['vistaprint-bday-bar-2026', 'thebash-sweet16-bar-2026'] },
    { id: 'allergies', ask: 'Does anyone have a food allergy?', label: 'Allergies', decisionType: 'multi', timingCategory: 'dietary_collection', options: [...ALLERGY_OPTIONS], default: null, when: 'T-7d', blocks: ['food'], noCostEffect: true, weight: 'high', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'One unflagged nut or dairy allergy is a safety issue, so it has to come from guests before the menu locks.', tier: 'reasoned' }, why: 'Collect allergies from the guest list before locking the menu: one unflagged nut or dairy allergy is a safety issue, not a courtesy.' },
    { id: 'dietary', ask: 'Any vegetarians or diets to cook around?', label: 'Diets and preferences', timingCategory: 'dietary_collection', options: [], default: null, when: 'T-7d', blocks: ['food'], weight: 'med', reversibility: 'costly', emotionalWeight: 'low', difmCapable: 'needs-host', priorityBasis: { rationale: 'A diet is a preference, not a danger, but the menu should have a dish for each; ask before it locks.', tier: 'reasoned' }, why: 'A guest who keeps a diet needs something to eat besides cake. Ask with the invite and plan one dish for them before the menu locks.' },
    { id: 'cake', follows: 'allergies', label: 'The cake', ask: 'How are you handling the cake?', options: ['Order a cake', 'Bake it', 'Cupcakes', 'Both cake + treats'], default: 'Order a cake', defaultWhy: 'It’s the moment everyone sings around. Order early; bakeries differ.', recommendedWhen: [{ say: true, when: { daysOut: { lt: 5 } }, pick: 'Cupcakes', because: 'A custom cake may not be ready in time. Some grocery bakeries need only a day, so call today.' }], when: 'T-7d', dependsOn: ['theme', 'headcount'], weight: 'med', reversibility: 'costly', emotionalWeight: 'high', difmCapable: 'can-derive', deliversHeartMoment: true, priorityBasis: { rationale: 'The lit cake is the centerpiece of the party, and an ordered one has to be placed ahead.', tier: 'reasoned' }, why: 'Ordered cakes need ~3–5 days lead; size scales with headcount (~1 slice/guest). The Sweetery: 3 to 5 days\' notice is usually enough for a standard cake with basic decoration, and 1 to 2 weeks is best for custom decoration, fondant or a larger cake. a public TV kids site puts a kids\' party cake order at 2 to 3 weeks out. The sources differ, so ask your bakery how much notice it needs.' },
    // SURPRISE OR ANNOUNCED, for a party where the guest of honor is an adult. The
    // sources disagree on when to invite (about two weeks, about four weeks), so the
    // call is asked at three weeks, between them, and the invitation row shows both.
    // The host as guest of honor settles it as announced (decisionSettledByData).
    { id: 'surprise', whenChoice: band(ADULTS), ask: 'Will the guest of honor know about the party ahead of time?', label: 'Surprise or announced?', options: [NOT_SURPRISE, SURPRISE], default: NOT_SURPRISE, defaultWhy: 'Not a surprise is the default: Hallmark says to make sure the guest of honor is comfortable in the spotlight before planning one, and that someone likely to notice odd behavior is better told than lied to. Change it if they would love one.', when: 'T-21d', timingProvenance: { tier: 'researched', verificationStatus: 'researched', sources: ['paperlesspost-surprise-2025', 'punchbowl-surprise'], claim: 'Send surprise invitations around four weeks before (Paperless Post: early enough for calendars, not so early the secret leaks) or about two weeks before (Punchbowl: wait as long as you can without being rude).', rationale: 'The two sources are two weeks and four weeks apart, so the call is asked at three weeks, between them, and the invitation row shows both.' }, blocks: ['logistics'], weight: 'low', reversibility: 'costly', emotionalWeight: 'med', difmCapable: 'needs-host', priorityBasis: { rationale: 'A surprise changes how guests arrive and what the invitation says, and it cannot be taken back once the invitations are out.', tier: 'reasoned' }, why: 'A surprise needs the guest of honor to be comfortable in the spotlight (Hallmark). It changes the invitation, the arrival time and who coordinates the door.', sources: ['hallmark-surprise-2023', 'paperlesspost-surprise-2025', 'punchbowl-surprise'] },
  ],

  milestones: [
    { id: 'bd_setdate', name: 'Set date, headcount target, budget', facts: ['date-set'], offsetDays: 21, owner: 'host', category: 'planning', risk: null },
    { id: 'bd_invite', name: 'Send invites + ask RSVP / allergies', offsetDays: 18, owner: 'host', dependsOn: ['bd_setdate'], category: 'guest', risk: { ifDelayed: 'Low RSVP visibility → wrong food/cake quantities', severity: 'med' } },
    { id: 'bd_cake', name: 'Order the cake (or plan to bake)', offsetDays: 7, owner: 'host', dependsOn: ['bd_invite'], category: 'food', risk: { ifDelayed: 'Bakeries book up; rush fees or no cake', severity: 'med' } },
    { id: 'bd_rsvp_close', name: 'Lock final headcount', offsetDays: 7, owner: 'host', dependsOn: ['bd_invite'], category: 'guest', risk: { ifDelayed: 'Over/under-buy food by 20-30%', severity: 'high' } },
    { id: 'bd_shop_nonperish', name: 'Buy decor, drinks, paper goods, favors', offsetDays: 3, owner: 'host', dependsOn: ['bd_rsvp_close'], category: 'shopping', risk: null },
    { id: 'bd_shop_fresh', name: 'Buy/pick up food + cake', offsetDays: 1, owner: 'host', dependsOn: ['bd_rsvp_close', 'bd_cake'], category: 'shopping', risk: { ifDelayed: 'Sold-out items / no cake', severity: 'med' } },
    { id: 'bd_setup', name: 'Decorate, set up food + drinks station', offsetDays: 0, owner: 'host', dependsOn: ['bd_shop_nonperish', 'bd_shop_fresh'], category: 'setup', risk: null },
    { id: 'event', name: 'The party', offsetDays: 0, owner: 'host', dependsOn: ['bd_setup'], category: 'event', risk: null },

    // ── AFTER THE DAY ────────────────────────────────────────────────────────
    // NEGATIVE offsetDays = days AFTER the party. What a birthday actually owes
    // afterward: knowing who gave what before the wrapping paper goes in the
    // trash, thanking them for it, the photos everyone took and nobody shared,
    // and the deposits that only come back if the host asks.
    { id: 'bd_after_gifts', name: 'Write down who gave what, before the paper is thrown out', offsetDays: -1, owner: 'host', dependsOn: ['event'], category: 'guest', risk: { ifDelayed: 'Cards and gifts get separated overnight and nobody can say who gave what', severity: 'high' } },
    { id: 'bd_after_photos', name: 'Pull the night\'s photos into one album everyone can see', offsetDays: -3, owner: 'host', dependsOn: ['event'], category: 'photo', risk: { ifDelayed: 'The photos stay on twenty phones and the guest of honor never sees most of them', severity: 'low' } },
    { id: 'bd_after_money', name: 'Close out the money — deposits back, final invoices paid', offsetDays: -5, owner: 'host', dependsOn: ['event'], category: 'budget', risk: { ifDelayed: 'A refundable deposit quietly kept, and a vendor still owed', severity: 'med' } },
    { id: 'bd_after_thanks', name: 'Send the thank-yous', offsetDays: -7, owner: 'host', dependsOn: ['event'], category: 'guest', risk: { ifDelayed: 'The longer it sits the harder it gets to write, and most never go out at all', severity: 'med' } },
  ],

  tasks: [
    { id: 't_invite', target: 'invite', facts: ['invites-out'], milestoneId: 'bd_invite', phase: 'guest', label: 'Send invites with date/time/place + RSVP-by + allergy ask', when: 'T-18d',
      // A surprise reads first. Its two sources disagree (about 2 weeks, about 4),
      // so the row shows both and does not pick: T-18d sits between them.
      copyByAnswer: {
        surprise: { [SURPRISE]: "Send the invitations with the date, time, place, RSVP-by and allergy ask, and make it plain that it is a secret (a digital invitation does that). The sources disagree on how far ahead: around four weeks (Paperless Post: early enough for calendars, not so early the secret leaks) or about two weeks (Punchbowl: wait as long as you can without being rude). This step is due between the two" },
        age_band: {
          [FIRST]: "Send invites with the date, time and place, an RSVP-by date, and a request that parents list their child's food allergies when they RSVP",
          [CHILD]: "Send invites with the date, time and place, an RSVP-by date, and a request that parents list their child's food allergies when they RSVP",
        },
      },
      sources: ['paperlesspost-surprise-2025', 'punchbowl-surprise', 'paperlesspost-invites', 'eatright-allergy-party-2024'] },
    { id: 't_rsvp', target: 'chase', facts: ['replies-chased'], milestoneId: 'bd_rsvp_close', phase: 'guest', label: 'Chase non-responders; lock the count', when: 'T-7d' },
    { id: 't_decor_shop', target: 'list', facts: [], shopClock: true, milestoneId: 'bd_shop_nonperish', phase: 'shopping', label: 'Decor, balloons, drinks, paper goods, favors run', when: 'T-3d' },
    { id: 't_food_shop', target: 'spread', facts: [], shopClock: true, milestoneId: 'bd_shop_fresh', phase: 'shopping', label: 'Food + pick up the cake', when: 'T-1d' },
    // ── MOVED OFF A DEAD SURFACE, 2026-09-23 ─────────────────────────────────
    // This was a `schedules.preparation` row at T-1d. It carried the conditional
    // copy below — authored the same week — and reached NO HOST, because the day
    // board drops every `T-Nd` row by rule and nothing else reads that block.
    // Retiring those 250 dead rows would have deleted this outright, so it moved
    // here instead: `playbookChecklist` resolves `copyByAnswer` on tasks, so the
    // conditional survives intact and now actually renders.
    //
    // THE ORIGINAL RULING, PRESERVED. All eleven day-of beats were audited
    // against `food_style`; only this one is false when the host is not cooking,
    // because you do not prep make-ahead sides for food someone else is making.
    // DROP-OFF CATERING AND ORDERED TRAYS BOTH LEAVE THE HOST SERVING — the
    // caterer drops the food and goes — so the rest of the beats survive, and
    // rewording them would have invented a caterer who is not there.
    //
    // Potluck deliberately keeps the base text: a potluck host still usually
    // makes something, so dropping the prep would be a different guess.
    //
    // "Charge the speaker" is the reason this row was worth saving rather than
    // dropping. It is the only mention of the speaker anywhere in this playbook,
    // and a flat battery at the cake moment is the kind of thing nobody plans for.
    { id: 't_prep_ahead', target: 'none', facts: [],
      milestoneId: 'bd_shop_fresh',
      phase: 'food',
      label: 'Prep the make-ahead sides; assemble the favor bags; charge the speaker',
      when: 'T-1d',
      copyByAnswer: { food_style: {
        'Order pizza/trays': 'Assemble the favor bags and charge the speaker — no sides to prep, the food is being brought in',
        'Drop-off catering': 'Assemble the favor bags and charge the speaker — no sides to prep, the food is being brought in',
      } } },
    { id: 't_decorate', target: 'day', facts: [], milestoneId: 'bd_setup', phase: 'setup', label: 'Hang decor, blow up balloons, set the table + food station', when: 'T0 -3h',
      copyByAnswer: { age_band: {
        [FIRST]: 'Hang decor and set the table + food station. Balloons pose a choking risk to children up to 8 years old (American Academy of Pediatrics), so decide where they go',
        [CHILD]: 'Hang decor and set the table + food station. Balloons pose a choking risk to children up to 8 years old (American Academy of Pediatrics), so decide where they go',
      } },
      sources: ['aap-choking-2026', 'evite-1st-birthday'] },
    { id: 't_chill', target: 'day', facts: [], milestoneId: 'bd_setup', phase: 'beverage', label: 'Chill drinks; set up the drinks station + ice', when: 'T0 -2h' },
    { id: 't_cake', target: 'day', facts: [], milestoneId: 'event', phase: 'food', label: 'Cake + candles moment; cut + serve', when: 'T0 +1:30' },
    putAwayStep('T0 +1:55', { whenChoice: PUT_AWAY_AT }),
    { id: 't_reset', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Hand out favors, bag trash + recycling, deflate/clear decor', when: 'T0 +3:00', whenChoice: { id: 'age_band', not: [FIRST] } },
    // A first birthday runs one to two hours (Evite, Pampers), so the reset starts at the two-hour limit.
    { id: 't_reset_first', target: 'day', facts: [], milestoneId: 'event', phase: 'cleanup', label: 'Hand out favors, bag trash + recycling, deflate/clear decor. A first birthday runs one to two hours, so this starts at the two-hour mark', when: 'T0 +2:00', whenChoice: band(FIRST), sources: ['evite-1st-birthday', 'pampers-1st-birthday-2026'] },
    { id: 't_after_giftlog', target: 'gifts', facts: [], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Go through the gifts with the guest list beside you and write down the giver next to each one — the cards come off in the unwrapping and this is the last hour anyone remembers', when: 'T0 +1d' },
    { id: 't_after_cashgifts', target: 'gifts', facts: [], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Record the cash and gift cards separately, with the amount, then put them somewhere that is not the card box on the counter', when: 'T0 +1d' },
    { id: 't_after_absent', target: 'gifts', facts: ['gifts-by-mail-logged'], milestoneId: 'bd_after_gifts', phase: 'guest', label: 'Add the gifts that arrived by mail or came from people who could not make it — those are the ones that get thanked last, if at all', when: 'T0 +1d' },
    { id: 't_after_album', target: 'guest-list', facts: [], milestoneId: 'bd_after_photos', phase: 'photo', label: 'Start a shared album and send the link to everyone who was there, asking them to drop in what they shot — you will get more in the first two days than in the next two months', when: 'T0 +3d' },
    { id: 't_after_bestshots', target: 'guests', facts: [], milestoneId: 'bd_after_photos', phase: 'photo', label: 'Pull out the handful of photos worth printing — the candles, the whole room together — and send those to the guest of honor on their own', when: 'T0 +3d' },
    { id: 't_after_deposits', target: 'vendors', facts: [], milestoneId: 'bd_after_money', phase: 'budget', label: 'Ask for the refundable deposits back: the venue or clubhouse hold, the rental damage deposit, the bounce-house or equipment security — none of them return on their own', when: 'T0 +5d' },
    { id: 't_after_invoices', noBarWithoutCaterer: 'Pay the last invoices while the numbers are fresh — anything that ran over', copyByAnswer: { '@noBar': 'Pay the last invoices while the numbers are fresh — the caterer\'s final headcount charge, anything that ran over' }, target: 'vendors', facts: [], catererOut: ['host-cooks', 'none-hired'], coversCaterer: true, otherVendors: ['bartender'], labelWithoutCaterer: 'Pay the last invoices while the numbers are fresh — the bartender\'s hours, anything that ran over', milestoneId: 'bd_after_money', phase: 'budget', label: 'Pay the last invoices while the numbers are fresh — the caterer\'s final headcount charge, the bartender\'s hours, anything that ran over', when: 'T0 +5d' },
    { id: 't_after_thanks', target: 'guest-list', facts: [], milestoneId: 'bd_after_thanks', phase: 'guest', label: 'Write the thank-yous off the gift log, naming the actual gift so it does not read as a form note', when: 'T0 +7d' },
    { id: 't_after_thanks_help', target: 'guest-list', facts: [], milestoneId: 'bd_after_thanks', phase: 'guest', label: 'Thank the people who did the work rather than brought a box — whoever picked up the cake, ran the grill, or stayed to clean up', when: 'T0 +7d' },

    // ── BY AGE BAND ──────────────────────────────────────────────────────────
    // Each row below shows only for the bands in its `whenChoice` and names the
    // registered sources behind it in `sources`. Wording follows the page it cites.

    // A first birthday
    { id: 't_first_length', target: 'details', facts: [], milestoneId: 'bd_setdate', phase: 'planning', label: "Set a start time around the baby's nap and plan one to two hours. Any longer and babies tend to get cranky", when: 'T-21d', whenChoice: band(FIRST), sources: ['evite-1st-birthday', 'pampers-1st-birthday-2026'] },
    { id: 't_first_list', target: 'guest-list', facts: [], milestoneId: 'bd_setdate', phase: 'guest', label: "Keep the list to immediate family and close friends: a first birthday does not have to be a big event. The American Academy of Pediatrics' rule of thumb for babies and toddlers is the child's age plus one, which is two child guests for a first birthday", when: 'T-21d', whenChoice: band(FIRST), sources: ['pampers-1st-birthday-2026', 'evite-1st-birthday', 'aap-playful-party-2022'] },
    { id: 't_first_food', protects: 'child', target: 'spread', facts: [], milestoneId: 'bd_cake', phase: 'food', label: 'Keep the food simple: finger foods that kids and adults can both eat, plus a smash cake or cupcakes. Cut food for infants and young children into pieces no larger than one-half inch', when: 'T-7d', whenChoice: band(FIRST), sources: ['evite-1st-birthday', 'aap-choking-2026'] },
    { id: 't_first_gifts', target: 'none', facts: [], milestoneId: 'bd_setup', phase: 'guest', label: 'Set a spot where guests can drop off gifts. At a large gathering, wait until after the party to open them; if you open them there, ask someone to keep track of who gave what so the thank-you cards can go out', when: 'T0 -2h', whenChoice: band(FIRST), sources: ['evite-1st-birthday'] },

    // A first birthday and a child: what the little ones can choke on, and who is watching
    { id: 't_choking', protects: 'child', target: 'spread', facts: [], milestoneId: 'bd_shop_fresh', phase: 'food', label: 'Keep the high-risk foods from any child under 4. Those are hot dogs, nuts and seeds, popcorn, whole grapes, hard, gooey or sticky candy, marshmallows, raw carrot sticks, raw fruit chunks, and chunks of meat or cheese. Hot dogs and grapes can be served only if completely chopped into tiny pieces. Children should eat sitting down, with an adult watching', when: 'T-1d', whenChoice: band(LITTLE), sources: ['aap-choking-2026'] },
    { id: 't_kid_allergy', protects: 'child', target: 'invite', facts: [], milestoneId: 'bd_invite', phase: 'guest', label: "Ask parents to list all of their child's food allergies when they RSVP. For a child who is dropped off, talk to the parents about an action plan and medication, ask how comfortable the child is giving epinephrine, and ask where the medication will be on the day", when: 'T-18d', whenChoice: band(LITTLE), sources: ['eatright-allergy-party-2024', 'monstermg-kids-party-2025'] },
    { id: 't_kid_allergy_food', protects: 'child', target: 'none', facts: [], milestoneId: 'bd_shop_nonperish', phase: 'shopping', label: 'Give non-food favors (small toys, books, trading cards, bubbles or glow sticks) so nobody has to guess about allergens. Keep the "safe" foods in a separate, clean area with their own cloths and utensils, and have everyone wash their hands before and after handling food', when: 'T-3d', whenChoice: band(LITTLE), sources: ['eatright-allergy-party-2024'] },
    { id: 't_kid_photos', target: 'none', facts: [], milestoneId: 'bd_setup', phase: 'photo', label: 'Take the photos yourself or name another adult to take them, so you are in the room for the cake', when: 'T0 -2h', whenChoice: band(LITTLE), sources: ['pbs-party-timeline-2018'] },

    // A child, 2 to 12
    { id: 't_kid_length', target: 'details', facts: [], milestoneId: 'bd_setdate', phase: 'planning', label: 'Plan the length by the youngest guest: under 90 minutes for toddlers, about 2 to 3 hours for school-aged kids, and 10 to 15 minutes for each game or activity. Plan around naptime', when: 'T-21d', whenChoice: band(CHILD), sources: ['aap-playful-party-2022'] },
    { id: 't_kid_count', target: 'guest-list', facts: [], milestoneId: 'bd_invite', phase: 'guest', label: "Count the kid guests: The American Academy of Pediatrics' rule of thumb for babies and toddlers is the child's age plus one, and Emily Post calls it still a good one. If you can, invite the whole group rather than leaving out one child, and if you are inviting only some of a class, mail or phone the invitations instead of handing them out at school", when: 'T-18d', whenChoice: band(CHILD), sources: ['aap-playful-party-2022', 'emilypost-kids-party'] },
    { id: 't_kid_adults', protects: 'child', target: 'guest-list', facts: [], milestoneId: 'bd_rsvp_close', phase: 'guest', label: 'Ask a relative or a sitter to help during the party, and line up trusted adults to walk the younger children to the bathroom, since they can wander. If parents are dropping off, confirm each pick-up time and keep a contact number for emergencies', when: 'T-7d', whenChoice: band(CHILD), sources: ['pbs-party-timeline-2018', 'monstermg-kids-party-2025'] },
    { id: 't_kid_clear', protects: 'child', target: 'none', facts: [], milestoneId: 'bd_shop_fresh', phase: 'setup', label: 'Clean the party area and put away anything hazardous or fragile', when: 'T-1d', whenChoice: band(CHILD), sources: ['pbs-party-timeline-2018'] },

    // A first birthday, a child or a teen: water
    { id: 't_water_watcher', protects: 'water', target: 'none', facts: [], milestoneId: 'bd_rsvp_close', phase: 'logistics', label: 'Name an adult Water Watcher if anyone will be near water, such as a pool or a water table. Their only job is the children in the water: no phone, no side conversations. A group of adults can take turns, rotating every 15 minutes', when: 'T-7d', whenChoice: band(MINORS), sources: ['cpsc-water-watcher-2017', 'pampers-1st-birthday-2026'] },

    // A teen (the Sweet 16 type has its own plan; this is what any teen party needs)
    { id: 't_teen_rules', protects: 'child', target: 'invite', facts: [], milestoneId: 'bd_invite', phase: 'guest', label: 'Make it an invited-guests-only party with no crashers, and set a start and end time (check local curfew laws). Talk the rules through with your teen first: no drinking, tobacco or other drugs, no leaving and coming back, lights always on, certain rooms off-limits', when: 'T-18d', whenChoice: band(TEEN), sources: ['aap-teen-parties-2024'] },
    { id: 't_teen_adults', protects: 'child', target: 'guest-list', facts: [], milestoneId: 'bd_rsvp_close', phase: 'guest', label: 'Line up the adults and keep the party small: The American Academy of Pediatrics says 10 to 15 teens for each adult, and at least one adult present at all times', when: 'T-7d', whenChoice: band(TEEN), sources: ['aap-teen-parties-2024'] },
    { id: 't_teen_supplies', protects: 'child', target: 'list', facts: [], milestoneId: 'bd_shop_nonperish', phase: 'shopping', label: 'Have plenty of food and drinks, and lock up your liquor and any prescription or over-the-counter medicines', when: 'T-3d', whenChoice: band(TEEN), sources: ['aap-teen-parties-2024'] },

    // Any adult: the host's rules when drinks are poured, the guest list, the venue
    { id: 't_host_rules', copyByState: { WA: 'Serve food throughout, especially foods high in protein and healthy fat. Keep non-alcoholic drinks out the whole time. Washington State suggests you stop serving alcohol one to two hours before the end. Line up safe rides home with ride-sharing, taxis or non-drinking designated drivers.' }, protects: 'ride', target: 'none', facts: [], milestoneId: 'bd_rsvp_close', phase: 'beverage', label: 'Serve food throughout, especially foods high in protein and healthy fat. Keep non-alcoholic drinks out the whole time. Stop serving alcohol at least an hour before the end. Check your state\'s rules. Line up safe rides home with ride-sharing, taxis or non-drinking designated drivers.', when: 'T-7d', whenChoice: [band(GROWN), { id: 'alcohol', not: ['No alcohol'] }], sources: ['wa-lcb-hosting-parties'] },
    { id: 't_lists', target: 'guest-list', facts: [], milestoneId: 'bd_invite', phase: 'guest', label: 'Keep an A-list and a B-list, and do not count on a share of guests declining, especially for a milestone birthday. Track dietary and accessibility needs in one sheet', when: 'T-17d', whenChoice: band(ADULTS), sources: ['vistaprint-bday-guide-2026'] },
    { id: 't_venue_check', target: 'venue', facts: [], milestoneId: 'bd_invite', phase: 'logistics', label: 'If you are renting a room, ask for its seated capacity, not its maximum (a room advertised for 50 may seat only 35 comfortably), and check access, parking, noise restrictions and cancellation terms before you pay a deposit', when: 'T-17d', whenChoice: band(ADULTS), sources: ['vistaprint-bday-guide-2026'] },

    // 70 or older
    { id: 't_older_involve', target: 'none', facts: [], milestoneId: 'bd_setdate', phase: 'planning', label: 'Ask the guest of honor what they want, from the theme and venue to the guest list and menu, and ask about their comfort level and mobility', when: 'T-21d', whenChoice: band(OLDER), sources: ['imprint-older-bday-2026'] },
    { id: 't_older_time', target: 'details', facts: [], milestoneId: 'bd_setdate', phase: 'planning', label: 'Choose an afternoon or early evening start: it is often better than a late-night party', when: 'T-21d', whenChoice: band(OLDER), sources: ['imprint-older-bday-2026'] },
    { id: 't_older_access', target: 'venue', facts: [], milestoneId: 'bd_setdate', phase: 'logistics', label: 'Check the place for level or ramp access, adequate parking, accessible restrooms, wide doorways and aisles, good lighting and quiet areas, from its website or a call. Put up signs for the food, the restrooms and the accessible areas', when: 'T-21d', whenChoice: band(OLDER), sources: ['imprint-older-bday-2026'] },
    { id: 't_older_food', protects: 'food', target: 'spread', facts: [], milestoneId: 'bd_rsvp_close', phase: 'food', label: 'Offer options for different diets: vegan, vegetarian, gluten-free, dairy-free and sugar-free, and consider allergies', when: 'T-7d', whenChoice: band(OLDER), sources: ['imprint-older-bday-2026'] },
    { id: 't_older_hearing', target: 'day', facts: [], milestoneId: 'bd_setup', phase: 'setup', label: 'Seat a guest with hearing loss with their back to the wall, away from the noisier areas and with a clear line of sight to the other guests. Keep the background music low or intermittent, offer a quieter room, and light the room well enough to see faces', when: 'T0 -2h', whenChoice: band(OLDER), sources: ['bfhd-hearing-2024'] },
    { id: 't_older_photos', target: 'none', facts: [], milestoneId: 'bd_setup', phase: 'photo', label: 'Assign one person, or a small team, to take photos and video so the guest of honor can enjoy the party', when: 'T0 -2h', whenChoice: band(OLDER), sources: ['imprint-older-bday-2026'] },

    // A surprise
    { id: 't_surprise_comfort', target: 'none', facts: [], milestoneId: 'bd_setdate', phase: 'planning', label: 'Make sure the guest of honor is comfortable in the spotlight; if not, scale the surprise back. If they are likely to notice odd behavior, tell them where you are going ahead of time: it is better for them to hear about the party first than to be upset by a lie meant to keep the secret', when: 'T-21d', whenChoice: surprised, sources: ['hallmark-surprise-2023'] },
    { id: 't_surprise_arrival', target: 'invite', facts: [], milestoneId: 'bd_invite', phase: 'guest', label: 'Put an arrival time in the invitation, 20 to 30 minutes before the guest of honor arrives, and name the time they arrive ("Please arrive no later than 6:45; [Name] will arrive at 7:00"). Appoint someone to coordinate arrivals, and tell guests who will be late to show up after the surprise', when: 'T-18d', whenChoice: surprised, sources: ['vistaprint-bday-guide-2026', 'paperlesspost-surprise-2025'] },
    { id: 't_surprise_hide', target: 'none', facts: [], milestoneId: 'bd_setup', phase: 'setup', label: 'Plan the hiding spots with the guest of honor in mind: not everyone enjoys an ambush from behind curtains, couches and door thresholds. Enlist a close friend as a distraction', when: 'T0 -2h', whenChoice: surprised, sources: ['paperlesspost-surprise-2025'] },
  ],

  purchases: [
    { id: 'p_mains', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Pizza or grill proteins (party trays)', category: 'food', qtyPerGuest: 0.5, unit: 'lb', where: ['Grocery', 'Costco', 'Pizzeria', 'Butcher'], unitCostRange: [3, 8], essential: true, buyAt: 'T-1d', alternatives: ['Frozen pizza (Costco) — cheaper than ordering, feeds same crowd', 'Deli sub tray — easy, no cooking, often cheaper per head', 'Rotisserie chickens — quick pickup, budget protein option'], provenance: { tier: 'trade-heuristic', confidence: 'medium', verificationStatus: 'established-consensus', note: '~0.5 lb main/guest for a casual party meal.', claim: '~0.5 lb of main food per guest is sufficient for a casual birthday party meal (pizza, trays, or grill)', sufficientWhen: '2+ hosting or catering guides for casual home parties confirm the 0.5 lb/guest range' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['warehouse-trays-2026', 'wings-extension-2026', 'usda-meat-2026'], lastVerified: '2026-11-25', claim: 'Party-tray protein priced per pound. A warehouse wing tray is 8 pounds for about $47, i.e. $5.88/lb and $0.65-0.67 a wing - three publishers agree on weight and price (one reports $5.99/lb, a later deli listing $6.49/lb). Raw grill proteins are cheaper: wings $2.49-2.67/lb retail and warehouse party wings $3.99/lb; BLS October 2026 puts boneless chicken breast at $4.10/lb, ground beef at $6.76/lb and pork chops at $4.18/lb. Pizza is not priced here: no chain publishes a national menu price and every figure found was a third-party aggregator\'s self-described average, so the pizza option is unsourced and the band rests on the tray and grill figures.', sufficientWhen: 'A warehouse tray price with its stated weight, against per-pound raw protein, confirms the band.' }, },
    { id: 'p_chips', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Chips', category: 'food', qtyPerGuest: 0.15, unit: 'lb', where: ['Grocery'], unitCostRange: [3.5, 7], essential: true, buyAt: 'T-3d', alternatives: ['Bag of chips + store-bought dip — cheapest side option'], provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['chips-bls-2026', 'chips-retail-2026'], lastVerified: '2026-11-25', claim: 'Chips per pound. BLS all-chips average $6.64/lb (October 2026); party-bag retail $3.64-5.87/lb at everyday prices (a temporary store-brand rollback reached $3.08/lb on 2026-11-25). Row split from a combined chips/veggie-tray/salad band 2026-08-18 — the old $1-3/lb band never matched any chips product.', sufficientWhen: 'Confirmed — BLS and retail figures converge tightly.' } },
    { id: 'p_veggietray', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Veggie tray', category: 'food', qtyFlat: 1, unit: 'tray (serves 12-30)', where: ['Grocery deli'], unitCostRange: [11, 42], essential: false, buyAt: 'T-1d', note: 'Serving count and price scale together — a smaller 40oz tray or a large 112oz platter.', provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['veggietray-publix-2026', 'veggietray-krogerwalmart-2026'], lastVerified: '2026-11-25', claim: 'Floor: a Kroger 40oz tray is $10.99 at its regular price ($9.99 on sale) and Target\'s 40oz tray $11.69-12.69, neither with a stated headcount. Ceiling: the Publix large platter was $41.99 when cited 2026-08-18; on 2026-11-25 Publix lists it as serving about 28 and shows only "starts at $37.99" for the platter, so the large-size price was not re-confirmed and the $42 ceiling rests on the August figure.', sufficientWhen: 'A current Publix (or other deli) large-platter price with its stated serving count re-confirms the ceiling.' } },
    { id: 'p_salad', bringerLabel: 'Your guests', friendsBringWhen: { id: 'food_style', in: ['Potluck'] }, item: 'Salad', category: 'food', qtyPerGuest: 0.25, unit: 'lb', where: ['Grocery'], unitCostRange: [2.8, 4.5], essential: false, buyAt: 'T-1d', note: 'A packaged deli-style tub, not a per-lb deli-counter price (not published online by any retailer).', alternatives: ['Pre-made pasta salad from deli — if running short on prep time'], provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['salad-kroger-2026', 'salad-walmart-2026'], lastVerified: '2026-11-25', claim: 'Packaged deli-style salad tubs: Kroger 48oz macaroni, potato and slaw tubs $8.49 (~$2.83/lb) and 16oz tubs $3.99 ($3.99/lb); Walmart 14oz garden pasta salad $3.74 (~$4.27/lb). Re-checked 2026-11-25: the floor rose from $1.33/lb because the August reading paired the 48oz size with the 16oz price. Deli-counter by-the-pound pricing (a closer match to how a party salad is often bought) is not published online by any retailer and remains unverified.', sufficientWhen: 'A deli-counter per-lb price would replace this packaged-tub proxy.' } },
    { id: 'p_cake', item: 'Cake or cupcakes', category: 'food', qtyFlat: 1, qtyPer: 15, unit: 'cake (serves ~15)', where: ['Bakery', 'Grocery'], unitCostRange: [18, 120], essential: true, buyAt: 'T-4d', note: 'Order 3–5 days ahead for a standard cake, 1–2 weeks for custom, fondant or a larger one (The Sweetery); a public TV kids site says 2–3 weeks for a kids\' party. ~1 slice/guest.', alternatives: ['Grocery sheet cake — add custom message, much cheaper', 'Costco half-sheet cake — feeds 30–48, lowest cost per slice'] , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-weddingcake-2026', 'retail-sheetcake-2026'], lastVerified: '2026-11-25', claim: 'A cake for ~15 costs $18-120 by channel: a Costco 10-inch round is about $17.99 for 12-16 and a half sheet $27.99 for 48 (up from $24.99); a grocery-store bakery runs $1-5 per slice (Publix sheet cakes from ~$24), a standard custom bakery $3-8 per slice.', sufficientWhen: 'Re-checked against bakery per-slice and warehouse sheet-cake pricing. Designer and fondant work at $8-20 per slice sits above this band. Commercial prices are stale after 45 days.' } },
    { id: 'p_softdrinks', item: 'Soft drinks', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], unitCostRange: [1, 2], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['beverage-singleserve-2026', 'juice-rtd-2026', 'soda-12pack-2026', 'bottledwater-case-2026', 'walmart-water-2026', 'dollargeneral-dasani-2026'], lastVerified: '2026-11-25', claim: 'A per-drink cost across mixed formats, and format is the whole story. Bought as multipacks the components are cheap: soda $0.25-0.60 a can from a 12-pack, water $0.12-0.24 a bottle from a 24- or 40-pack. Bought singly - which is what a self-serve tub of bottles is - a 20oz soda is $2.29-3.39 ($2.48 at one store on 2026-11-25). Ready-to-drink juice sits between at $0.69-0.88 an 8oz serving from a $10.97-14.09 gallon, well above the $0.60 that reconstituted concentrate works out to. A table mixing bottles and poured servings lands in this band; an all-multipack table would sit below it. Water prices read 12/30/2026; the other figures here were not re-read.', sufficientWhen: 'A shopping list at the actual format mix - how many single bottles against how many poured from multipacks - divided per drink, confirms the band.' }, },
    { id: 'p_softdrinks_juice', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Juice', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soft drinks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_softdrinks_water', partOf: 'p_softdrinks', pricedWith: 'p_softdrinks', item: 'Bottled water', category: 'beverage', qtyPerGuest: 2, unit: 'drinks', where: ['Grocery', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the soft drinks line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_alcohol', friendsBringWhen: { id: 'alcohol', in: ['BYOB'] }, item: 'Beer / wine (adult parties)', category: 'beverage', qtyPerGuest: 3, unit: 'drinks', where: ['Liquor store', 'Grocery'], unitCostRange: [3, 6], essential: false, buyAt: 'T-3d', dependsOnDecision: 'alcohol', whenChoice: band(GROWN), note: 'Three a guest over a 3-hour party. Vistaprint: two drinks a person the first hour and one for each hour after, nonalcoholic included (four over three hours). The Bash: three to four alcoholic drinks an adult over two to three hours. The sources differ; three is the low end of The Bash and under Vistaprint\'s four.' , provenance: { tier: 'researched', confidence: 'low', verificationStatus: 'researched', sources: ['vistaprint-bday-bar-2026', 'thebash-sweet16-bar-2026'], lastVerified: '2026-12-10', claim: 'Vistaprint budgets two drinks per person for the first hour and one for each additional hour, nonalcoholic drinks included (four over three hours). The Bash says three to four alcoholic drinks per adult for a two- to three-hour party. Three a guest is the low end of the second and under the first; no source says three.', note: 'Held at three, as it was before the sources were checked: the more conservative of two figures that disagree. A host who knows the crowd moves it.' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['beer-retail-2026', 'beer-budget-2026', 'wine-retail-2026', 'wine-statewide-2026'], lastVerified: '2026-11-25', claim: 'This band is a sum of separately-priced drink families, not a single quoted item: domestic lager $0.80-1.20 per 12oz (about $20-22 a 24-pack), craft $1.50-3.00; everyday table wine $8-15 a bottle, mid-range $15-30. Each component is cited to its own registered source; the summed band is therefore low-confidence by construction.', sufficientWhen: 'Current shelf prices for one pack of each named component at the same store, summed to the per-serving band, confirm the range.' } },
    { id: 'p_ice', item: 'Ice', category: 'beverage', qtyPerGuest: 1.5, unit: 'lb', where: ['Grocery', 'Gas station'], unitCostRange: [0.2, 0.4], essential: true, buyAt: 'T0', note: 'Commonly forgotten. ~1.5 lb/guest for drinks + coolers.', provenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'researched', sources: ['bar-provision-2026'], note: 'Grounded to bar-provision-2026: ~1.5 lb ice/guest is the source-stated ice provisioning rate.', claim: '~1.5 lb of ice per guest is sufficient for chilling and serving drinks at a 3-hour birthday party', sufficientWhen: '2+ hosting guides or caterer recommendations for indoor party beverage service confirm the 1.5 lb/guest range' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['ice-retail-2026', 'ice-warehouse-2026'], lastVerified: '2026-11-25', claim: 'Bagged ice 2026: warehouse clubs run 10-12c per pound (a 20lb bag is $1.75-2.50 at Sams Club, $1.80-2.50 at Costco); grocery and gas-station bags cluster 23-31c/lb (BJs and 7-Eleven 20lb about $4.49-4.79, Giant 20lb $4.99, Publix 16lb $4.99); small bags and hardware stores reach 41-45c/lb. Convenience ice is more than four times warehouse ice per pound.', sufficientWhen: 'Current shelf prices for one 20lb bag at a warehouse club and one at a grocery store confirm the per-pound spread.' } },
    // The bar's spirits, mixers and garnish: one shared builder (../barSpirits.js).
    ...barSpiritsLines({ when: { id: 'alcohol', in: ['Full bar / signature drink'] }, drinksPerGuest: 3, drinksBasis: 'the playbook\'s own 3 drinks a guest' })
      .map((line) => ({ ...line, whenChoice: [band(GROWN), line.whenChoice] })),
    { id: 'p_decor', item: 'Decorations (balloons, banner, theme kit)', category: 'decor', qtyFlat: 1, unit: 'kit', where: ['Party store', 'Amazon', 'Target'], unitCostRange: [20, 60], essential: false, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['balloon-kits-2026', 'balloon-bulk-2026', 'banner-retail-2026', 'disposable-kit-2026'], lastVerified: '2026-11-25', claim: 'A sum of separately-priced components, not one quoted item. Balloon garland kit $12.09 for 94-124 latex balloons wholesale, or $36.99-55.99 for a 16ft kit at a specialist retailer (custom kits from $38.99); a party-store banner $1.25, with generic non-personalised backdrops $9.99-25.99; disposable table covers $1.00 each for a 54x108 single. Summed, a decor kit lands about $14 at the bulk end and about $64 with a larger balloon kit and a backdrop, which brackets this band. Custom printed backdrops ($49-98) are a different product and are excluded. Low confidence by construction: the mix is ours, only the components are priced.', sufficientWhen: 'Current shelf prices for one balloon garland kit, one banner and one table cover at the same retailer, summed, confirm the band.' }, },
    { id: 'p_candles', item: 'Birthday candles', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Grocery', 'Party store'], unitCostRange: [2, 6], essential: true, buyAt: 'T-1d', note: 'Commonly forgotten.' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['birthdaycandles-lighters-2026', 'lighters-retail-2026', 'candles-retail-2026'], lastVerified: '2026-11-25', claim: 'Birthday candles with a lighter. A 24-count pack of thin striped wax candles is $0.69 wholesale to $1.19 retail ($0.029-0.05 each) - a distinct product from pillars, votives or LEDs. A single disposable butane multi-purpose lighter is $3.69-5.59 ($3.69-4.19 at two big-box listings on 2026-11-25). Together about $4.38-6.78, which brackets this band; a refillable lighter at $26.95 is a different class and would exceed it.', sufficientWhen: 'One candle multipack and one disposable utility lighter, summed, confirm the band.' }, },
    { id: 'p_candles_lighter', partOf: 'p_candles', pricedWith: 'p_candles', item: 'A lighter', category: 'decor', qtyFlat: 1, unit: 'set', where: ['Grocery', 'Party store'], essential: true, buyAt: 'T-1d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the birthday candles line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_favors', item: 'Party favors / goodie bags', category: 'decor', qtyPerGuest: 1, unit: 'favor', where: ['Party store', 'Amazon'], unitCostRange: [1, 5], essential: false, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['zola-favors-2026', 'theknot-realweddings-2025'], lastVerified: '2026-11-25', claim: 'A per-guest favor runs $1-5, with $3 the typical mid-range spend; 56 percent of couples keep favors at $5 or less per guest. Tiers as published: budget at or under $1, mid-range $2-3, premium $5 and up.', sufficientWhen: 'Confidence is low on purpose: the surveys behind this price wedding favors, and these are shower, birthday and graduation favors. The product class is the same - a small per-guest keepsake - but the sample is not, so treat the band as transferred rather than measured. Replace it if a non-wedding favor survey is ever found.' } },
    { id: 'p_tableware', item: 'Paper plates', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], unitCostRange: [0.25, 2.5], essential: true, buyAt: 'T-3d' , costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-11-25', claim: 'A per-guest place setting runs $0.25-2.50 depending entirely on channel: bulk restaurant supply puts plates at $0.08-0.15 each and foam at $0.09, a grocery shelf puts the same basic paper plate at $0.25-0.40, and premium plastic or compostable runs $0.15-0.35 per plate. A setting is 2-3 plates, 2-3 cups, cutlery and 2-3 napkins.', sufficientWhen: 'Re-checked against per-plate pricing and place-setting norms. A deep bulk buy lands near the floor and premium or compostable near the ceiling - the 12x spread is the channel, not uncertainty. Add 10-15% for spills and unexpected guests. Sets that bundle flutes, koozies, linens or table covers are a different product and are priced separately.' } },
    { id: 'p_tableware_cups', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Cups', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_napkins', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Napkins', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_tableware_cutlery', partOf: 'p_tableware', pricedWith: 'p_tableware', item: 'Plastic cutlery', category: 'rental', qtyPerGuest: 1.5, unit: 'set', where: ['Grocery', 'Party store', 'Costco'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the paper plates line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_paper', item: 'Paper goods (tablecloth, foil, leftover containers)', category: 'logistics', qtyFlat: 1, unit: 'kit', where: ['Grocery', 'Costco'], unitCostRange: [10, 20], essential: true, buyAt: 'T-3d' , provenance: { tier: 'estimate', confidence: 'low', verificationStatus: 'synthesized' }, costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['disposable-kit-2026', 'foil-wrap-2026', 'disposables-bulk-2026', 'disposables-partyqty-2026'], lastVerified: '2026-11-25', claim: 'A sum of separately-priced components, not one quoted item. Table covers $1.00 each for a 54x108 single (multi-packs $21.99 per 32); aluminum foil $0.08-0.14 per square foot ($5.99 for 75 sq ft standard, $16.49 for 130 sq ft heavy duty); foil pans $1.18-4.45 each in small packs or $22.99 per 50 in bulk; gallon storage bags $0.09-0.26 each; disposable plates and cutlery about 6 cents a plate in bulk and $0.25-0.40 at grocery. Every component is cited to its own registered source; the summed kit band is low-confidence by construction.', sufficientWhen: 'Current shelf prices for each named component at one retailer, summed to the kit, confirm the band.' } },
    { id: 'p_cleanup', item: 'Trash and recycling bags', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], unitCostRange: [7, 18], essential: true, buyAt: 'T-3d', note: 'Commonly forgotten: extra trash + a recycling bag.' , costProvenance: { tier: 'researched', confidence: 'low', verificationStatus: 'cited', sources: ['costco-cleaning-2026', 'trashbags-retail-2026'], lastVerified: '2026-11-25', claim: 'A cleanup kit runs $7-18 as the sum of its parts: about a dozen trash and recycling bags at 10 cents each from a warehouse or 11-17 cents at grocery and big-box, two rolls of paper towels at about $1.97 warehouse, and a canister of wipes at about $4.27 or a dish-soap pack at $14.74 shared across events.', sufficientWhen: 'Confidence is low on purpose: no source prices a cleanup kit, because nobody sells one. This band is a sum of individually-priced components, so treat it as an envelope rather than a quote. The spread is the channel - warehouse packs against a grocery shelf - and a host who already owns soap and towels lands well under the floor. Kits that also carry gloves, foil or to-go containers are a different bundle.' } },
    { id: 'p_cleanup_towels', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Paper towels', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the trash and recycling bags line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
    { id: 'p_cleanup_wipes', partOf: 'p_cleanup', pricedWith: 'p_cleanup', item: 'Wet wipes', category: 'cleanup', qtyFlat: 1, unit: 'kit', where: ['Grocery'], essential: true, buyAt: 'T-3d', unitCostRange: [0, 0], provenance: { tier: 'heuristic', confidence: 'low', verificationStatus: 'synthesized', sources: [], note: 'Split from a combined line (owner ruling 11/23/2026, batch 4). No price of its own: the trash and recycling bags line\'s band covered the whole set and still does, so the total is unchanged. The quantity is that line\'s own.' } },
  ],

  rentalsGap: [
    { item: 'Folding tables', qtyFlat: 2, note: 'food + gift table — borrow or rent if short' },
    { item: 'Chairs', qtyPerGuest: 0.6, note: 'not everyone sits at a casual party; ~60% seating' },
    { item: 'Coolers', qtyFlat: 2, note: 'drinks + ice; borrow if needed' },
  ],

  vendors: [
    { category: 'Venue / party room', required: false, altToDIY: 'Host at home or a free park shelter instead of a rented room', when: 'T-21d', costRange: [100, 400], costUnit: 'flat' },
    { category: 'Catering / food', required: false, altToDIY: 'Pizza or grocery trays instead of catering', when: 'T-10d', costRange: [10, 25], costUnit: 'per guest', costProvenance: { tier: 'researched', confidence: 'medium', verificationStatus: 'cited', sources: ['paperlust-wedding-catering-2026', 'foodtruck-roaminghunger-2024', 'catering-chefry-2026'], lastVerified: '2026-11-23', claim: 'Per person, food only: taco truck $9-15 and gourmet or BBQ food truck $15-28 (Paperlust 2026); taco $12-15 and pizza, BBQ or burger $15-25 (Roaming Hunger); drop-off catering $15-30 (Chefry). This $10-25 a guest band runs from the taco-truck tier to the drop-off and food-truck tiers. A truck minimum ($1,200-1,500) can set the price at a small party.', sufficientWhen: 'A local caterer quote for this menu at this headcount.' } },
    { category: 'Entertainment (clown, magician, DJ, bounce house)', required: false, altToDIY: 'A playlist + simple games', when: 'T-14d', costRange: [150, 400], costUnit: 'flat' },
    { category: 'Cake / bakery', required: false, altToDIY: 'Bake or buy a grocery cake', when: 'T-7d', costRange: [25, 90], costUnit: 'flat' },
  ],

  risks: [
    { id: 'r_cake', target: 'vendors', trigger: 'Cake ordered too late', severity: 'med', mitigation: 'Order 3–5 days ahead; have a grocery-cake backup.' },
    // KID-WORDED ON AN EVENT WITH NO KIDS (2026-10-06). This read "Kid food
    // allergies not collected" unconditionally, and on the Santa Fe 80th —
    // thirty adults flying in, zero children — it was the ONLY row in the
    // host's risk lane. A milestone birthday is the common case for this
    // playbook and the common case was the one it got wrong.
    // Re-scoped rather than gated: allergies at a thirty-person seated dinner
    // are a real uncollected hazard with or without a child in the room, so
    // dropping the row for adults would trade a false positive for a false
    // negative. `kidsTrigger` restores the sharper wording when kids are
    // actually coming, read through the same `eventHasKids` predicate the
    // decisions and checklist already use.
    { id: 'r_allergy', sources: ['eatright-allergy-party-2024'], hazard: 'allergy', target: 'allergy', trigger: 'Guest food allergies not collected', kidsTrigger: 'Kid food allergies not collected', severity: 'critical', mitigation: 'Ask allergies with the invite; label nut-free options as a flag to check, not a clearance; ask the guest or parent about every dish.',
      copyByAnswer: { mitigation: { age_band: {
        [FIRST]: 'Ask parents for food allergies at RSVP, label nut-free options as a flag, not a clearance, and ask guest or parent about every dish.',
        [CHILD]: 'Ask parents for food allergies at RSVP, label nut-free options as a flag, not a clearance, and ask guest or parent about every dish.',
      } } } },

    // BY AGE BAND (same gate and `sources` rule as the tasks)
    { id: 'r_balloons', target: 'day', trigger: 'Balloons within reach of young children', severity: 'high', whenChoice: band(LITTLE), sources: ['aap-choking-2026', 'evite-1st-birthday', 'pampers-1st-birthday-2026'], mitigation: 'Pediatricians: balloons are a choking risk for children up to 8. Evite: fine as decor, but a hazard for younger kids, so ask older kids and adults to help watch the small ones.' },
    { id: 'r_older_sibling', target: 'day', trigger: 'An older child hands a small child a food or toy that can choke them', severity: 'high', whenChoice: band(LITTLE), sources: ['aap-choking-2026'], mitigation: 'Pediatricians: many choking incidents happen when older brothers or sisters give dangerous foods, toys or small objects to a younger child. Tell the older kids, and keep the high-risk foods off the table the little ones reach.' },
    { id: 'r_underage_host', target: 'guests', trigger: 'Someone under 21 is served a drink at your party', severity: 'high', whenChoice: [band(TEEN, DRY, TWENTY_FIRST), { any: [band(TEEN, DRY), { bar: true }] }], sources: ['niaaa-social-host-2019', 'wa-lcb-hosting-parties', 'aap-teen-parties-2024'], mitigation: 'The host is responsible for keeping anyone under 21 from drinking; social host laws put liability on whoever controls the place (NIAAA; other states differ). Pediatricians: parents are legally responsible for a minor served alcohol at home.',
      // 18 to 20 are adults, so the sentence about minors is not theirs (owner 12/10/2026).
      copyByAnswer: { mitigation: { age_band: { [DRY]: 'The host is responsible for keeping anyone under 21 from drinking; social host laws put liability on whoever controls the place (NIAAA; other states differ).' } } } },
    { id: 'r_21st', target: 'day', trigger: 'Guests drink far more than usual at a 21st', severity: 'high', whenChoice: [band(TWENTY_FIRST), { bar: true }], sources: ['rutledge-21st-2008', 'wa-lcb-hosting-parties'], mitigation: 'A 2008 study of 2,518 college students: 83% drank at their 21st, 12% of those reported 21 drinks (self-reported, abstract only). Serve food, keep non-alcoholic drinks out, stop serving at least an hour before the end, and arrange rides.' },
    { id: 'r_surprise_noticed', target: 'guests', trigger: 'The guest of honor notices odd behavior and is stressed by the secret', severity: 'med', whenChoice: surprised, sources: ['hallmark-surprise-2023'], mitigation: 'Hallmark: if they are likely to notice, tell them where you are going ahead of time. It is better for them to find out about the party beforehand than to be upset or stressed by a lie intended to keep the secret.' },
  ],

  contingencies: [
    { id: 'c_rain', when: 'r_weather', plan: 'Move indoors or set up a 10x10 canopy; notify guests the morning of.' },
    { id: 'c_cake', when: 'r_cake', plan: 'Grab a grocery sheet cake + candles same-day; nobody will know.' },
  ],

  schedules: {
    preparation: [
      { when: 'T0 -3h', what: 'Decorate, blow up balloons, set food + drinks stations' },
    ],
    setup: [
      { when: 'T0 -2h', what: 'Chill drinks; build the drinks station + ice; stage trash/recycling' },
    ],
    program: [
      { when: 'T0', what: 'Doors: greet people, drinks out, music on' },
      { when: 'T0 +30m', what: 'Food out while everyone’s still arriving' },
      { when: 'T0 +1:15', what: 'Cake, candles and the song — do it before anyone starts leaving' },
      { when: 'T0 +1:40', what: 'Gifts if there are gifts; someone writes down who gave what' },
      { when: 'T0 +2h', what: 'The hang — this is the actual party, don’t over-program it', whenChoice: { id: 'age_band', not: [FIRST, CHILD] } },
      { when: 'T0 +3:30', what: 'Wind down: thank people as they go', whenChoice: { id: 'age_band', not: [FIRST, CHILD] } },
      // The day's length by age, only as the pages state it.
      { when: 'T0 +2h', what: 'Wrap up: a first birthday runs one to two hours, planned around the baby’s nap. Say goodbyes', whenChoice: band(FIRST), sources: ['evite-1st-birthday', 'pampers-1st-birthday-2026'] },
      { when: 'T0 +1:30', what: 'Toddlers: wrap up for the youngest guests, who can manage under 90 minutes. School-aged kids can last about 2 to 3 hours', whenChoice: band(CHILD), sources: ['aap-playful-party-2022'] },
      { when: 'during', what: 'Plan 10 to 15 minutes for each game or activity, and watch for naptime', whenChoice: band(CHILD), sources: ['aap-playful-party-2022'] },
      { when: 'T0 +3h', what: 'School-aged kids last about 2 to 3 hours: wind down and say goodbyes', whenChoice: band(CHILD), sources: ['aap-playful-party-2022'] },
    ],
    cleanup: [
      { when: 'during', what: 'Bus into a tub; keep a trash + recycling bag visible' },
      { when: 'T0 +3h', what: 'Favors out, bag trash/recycling, deflate/clear decor', whenChoice: { id: 'age_band', not: [FIRST] } },
      { when: 'T0 +2h', what: 'Favors out, bag trash/recycling, deflate/clear decor', whenChoice: band(FIRST), sources: ['evite-1st-birthday', 'pampers-1st-birthday-2026'] },
    ],
  },

  knowledge: {
    governanceVersion: '1.0.0',
    verificationStatus: 'synthesized',
    note: 'Quantities reflect common US host/party rules of thumb (~0.5 lb main/guest, ~1 cake slice/guest, ~2 drinks/guest for a 3h party, ~1.5 lb ice/guest). Authored as established-consensus / trade-heuristic and labeled synthesized until a foreground verification pass attaches citations. No fabricated sources. Version 1.3.0: the rows an age band adds or changes each name their registered sources in `sources` (the base quantities stay synthesized).',
    sources: [],
  },
};

export default birthday;
