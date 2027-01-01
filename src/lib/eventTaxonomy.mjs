// ─── Canonical Event Taxonomy (single source of truth) ─────────────────────
// Sprint 53 engine hardening (Task 1/2). ONE table maps every event type to its
// answer on EACH engine axis. Five classifiers used to carry their own keyword
// logic and could disagree on off-taxonomy input ("Welcome Dinner" → solve null /
// intake home_hosted / shares FALLBACK — three engines, three treatments). They
// now ALL derive from here, so one type resolves one way everywhere.
//
// IMPORTANT — these are DIFFERENT AXES, not one family for everything:
//   • solveFamily      — 29 backward-solve graphs (eventSolve GRAPHS). null = honest
//                        "no model yet, no fake preview" (NEVER silently a wedding).
//   • family           — 5 intake/budget families (home_hosted, full_service,
//                        corporate, host_driven, travel_led). Drives intake chrome,
//                        budget per-head bands, and the not-included list. This is the
//                        axis that was duplicated verbatim in App.js + confidence.js.
//   • shareFamily      — 3 budget-breakdown share tables + fallback
//                        (wedding | corporate | private | fallback). Coarser than
//                        `family` by design; the two axes MAY differ for one type
//                        (e.g. Holiday Party → family:home_hosted, shareFamily:private).
//   • recordKind       — derived from family: home_hosted ⇒ 'event' (a self-host
//                        planning their own party); everything else ⇒ 'client'.
//   • roster key       — the canonical type IS the CURATED_VENDORS key (vendor lib).
//
// Off-taxonomy + alias names resolve through TYPE_ALIASES then the single ordered
// KEYWORDS list — and NEVER to the maximal (wedding/full_service) family. Unknown
// input falls to the safe middle: family host_driven, shareFamily fallback,
// solveFamily null.
//
// CommonJS on purpose: the node-testable engine (eventSolve.js, run via
// `node src/lib/eventSolve.js` + backtest scripts) requires this directly, while
// the webpack/ESM surfaces (App.js, budgetEstimator/*, vendorCategoriesByType)
// import it via interop.

// type → { parent, solveFamily, family, shareFamily, travel, multiDay, cultural }
import { mourningIn, isRepastText, laterMourningType } from './griefWords.mjs';

const EVENT_TAXONOMY = {
  // ── Weddings & Celebrations ───────────────────────────────────────────────
  'Wedding':            { parent: 'Weddings & Celebrations', solveFamily: 'wedding',          family: 'full_service', shareFamily: 'wedding'  },
  'Elopement':          { parent: 'Weddings & Celebrations', solveFamily: 'elopement',        family: 'travel_led',   shareFamily: 'wedding',  travel: true },
  'Engagement Party':   { parent: 'Weddings & Celebrations', solveFamily: 'engagement_party', family: 'host_driven',  shareFamily: 'wedding'  },
  'Vow Renewal':        { parent: 'Weddings & Celebrations', solveFamily: 'vow_renewal',      family: 'full_service', shareFamily: 'wedding'  },
  'Anniversary':        { parent: 'Weddings & Celebrations', solveFamily: 'anniversary',      family: 'host_driven',  shareFamily: 'private'  },
  'Bridal Shower':      { parent: 'Weddings & Celebrations', solveFamily: 'bridal_shower',    family: 'host_driven',  shareFamily: 'wedding'  },
  'Baby Shower':        { parent: 'Weddings & Celebrations', solveFamily: 'baby_shower',      family: 'host_driven',  shareFamily: 'private'  },
  'Gender Reveal':      { parent: 'Weddings & Celebrations', solveFamily: 'gender_reveal',    family: 'host_driven',  shareFamily: 'fallback' },
  'Birthday':           { parent: 'Weddings & Celebrations', solveFamily: 'birthday',         family: 'host_driven',  shareFamily: 'private'  },
  'Sweet 16':           { parent: 'Weddings & Celebrations', solveFamily: 'sweet16',          family: 'full_service', shareFamily: 'private'  },
  'Quinceañera':        { parent: 'Weddings & Celebrations', solveFamily: 'quinceanera',      family: 'full_service', shareFamily: 'wedding',  cultural: 'latin' },
  'Graduation':         { parent: 'Weddings & Celebrations', solveFamily: 'graduation',       family: 'host_driven',  shareFamily: 'private'  },
  'Retirement Party':   { parent: 'Weddings & Celebrations', solveFamily: 'retirement_party', family: 'host_driven',  shareFamily: 'private'  },
  'Reunion':            { parent: 'Weddings & Celebrations', solveFamily: 'reunion',          family: 'host_driven',  shareFamily: 'private'  },
  'Surprise Proposal':  { parent: 'Weddings & Celebrations', solveFamily: 'proposal',         family: 'host_driven',  shareFamily: 'fallback' },
  'Bachelorette Party': { parent: 'Weddings & Celebrations', solveFamily: 'bachelorette',     family: 'host_driven',  shareFamily: 'fallback', travel: true },
  'Bachelor Party':     { parent: 'Weddings & Celebrations', solveFamily: 'bachelorette',     family: 'host_driven',  shareFamily: 'fallback', travel: true },

  // ── Corporate ─────────────────────────────────────────────────────────────
  // NOTE: Holiday Party keeps shareFamily 'private' (its current resolved value) under
  // the Corporate parent — the axes are allowed to differ; documented drift.
  // FAMILY MOVED TO home_hosted (11/20/2026, seasonal leftovers). As 'corporate'
  // its budget's "this number leaves out" line named employee travel and
  // speaker or talent fees for a party in someone's living room. Thanksgiving
  // Hosting, Friendsgiving and New Year's Eve Party are home_hosted; so is this.
  // The TYPE cannot tell a home party from an office one — "office party" and
  // "company party" resolve here (KEYWORDS below) — so the family has to be one
  // whose list is true for both: home_hosted's (serveware, gifts, cleaning,
  // tips) is; corporate's (employee travel, speakers, swag, AV) is not true at
  // home. `parent` stays 'Corporate' (picker grouping only). The playbook's
  // per-guest band prices this type, so no budget number moves.
  'Holiday Party':      { parent: 'Corporate', solveFamily: 'holiday_party',     family: 'home_hosted', shareFamily: 'private'   },
  'Board Meeting':      { parent: 'Corporate', solveFamily: 'board',             family: 'corporate', shareFamily: 'corporate' },
  'Conference':         { parent: 'Corporate', solveFamily: 'corporate',         family: 'corporate', shareFamily: 'corporate', multiDay: true },
  'Product Launch':     { parent: 'Corporate', solveFamily: 'product_launch',    family: 'corporate', shareFamily: 'corporate' },
  'Team Retreat':       { parent: 'Corporate', solveFamily: 'team_retreat',      family: 'corporate', shareFamily: 'corporate', travel: true, multiDay: true },
  'Town Hall':          { parent: 'Corporate', solveFamily: 'town_hall',         family: 'corporate', shareFamily: 'corporate' },
  'Training / Workshop':{ parent: 'Corporate', solveFamily: 'training_workshop', family: 'corporate', shareFamily: 'corporate' },
  'Award Ceremony':     { parent: 'Corporate', solveFamily: 'award_ceremony',    family: 'corporate', shareFamily: 'corporate' },
  'Client Dinner':      { parent: 'Corporate', solveFamily: 'client_dinner',     family: 'corporate', shareFamily: 'corporate' },

  // ── Social & Fundraising ──────────────────────────────────────────────────
  'Fundraiser / Gala':  { parent: 'Social & Fundraising', solveFamily: 'gala',             family: 'full_service', shareFamily: 'corporate' },
  // School-year fundraiser run by parent volunteers (authored 2026-08-21, W1.4).
  // solveFamily 'gala' on purpose: it is the same backward-solve shape (goal →
  // venue → sales → the night), at school scale. family host_driven, NOT
  // full_service — an all-volunteer committee, nothing contracted at gala scale.
  'PTA / Booster Fundraiser': { parent: 'Social & Fundraising', solveFamily: 'gala',       family: 'host_driven',  shareFamily: 'fallback' },
  'Networking Event':   { parent: 'Social & Fundraising', solveFamily: 'networking_event', family: 'corporate',    shareFamily: 'corporate' },
  'Wellness Retreat':   { parent: 'Social & Fundraising', solveFamily: 'wellness_retreat', family: 'travel_led',   shareFamily: 'fallback', travel: true, multiDay: true },
  // Group Trip (G61, 11/19/2026, owner ruling 11/16/2026): a girls' trip, a golf
  // weekend, a friends' trip — see data/groupTrip.js. The axes match Wellness
  // Retreat, where "girls trip" resolved until now, so the budget family, the
  // travel exclusions and the multi-day Pass stamp a host saw do not move.
  // solveFamily 'bachelorette': that graph IS a friends' trip (dates and budget,
  // group chat, destination, buy-in, lodging, travel, itinerary, balances);
  // the wellness graph is a ticketed program with registration and COIs.
  'Group Trip':         { parent: 'Social & Fundraising', solveFamily: 'bachelorette',     family: 'travel_led',   shareFamily: 'fallback', travel: true, multiDay: true },
  // Couples Trip (12/10/2026, owner approval): a trip for two (a couples getaway,
  // an anniversary trip, a cruise, a babymoon) — see data/couplesTrip.js. The
  // axes match Group Trip (travel_led, multi-day, travel) so the budget family,
  // the travel exclusions and the multi-day Pass stamp behave the same.
  // solveFamily null on purpose: the 'bachelorette' graph Group Trip borrows
  // collects a budget buy-in from a group and locks a group chat, and the
  // wellness graph is a ticketed program; neither is a trip for two, and no
  // registered source supports a new graph. null is the honest "no model yet".
  'Couples Trip':       { parent: 'Social & Fundraising', solveFamily: null,               family: 'travel_led',   shareFamily: 'fallback', travel: true, multiDay: true },
  'Other':              { parent: 'Social & Fundraising', solveFamily: null,               family: 'host_driven',  shareFamily: 'fallback' },

  // ── At-Home Gatherings ────────────────────────────────────────────────────
  'Dinner Party':       { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Brunch (12/12/2026, owner: "There is not Brunch event and playbook"): its
  // own type, split out of the Dinner Party alias — see data/brunch.js. Same
  // axes as Dinner Party, so the budget family and the exclusions do not move.
  'Brunch':             { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Watch Party':        { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Game Night':         { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Housewarming':       { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Get-Together':       { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Popular African American hosted at-home events (board-recruited 2026-06-18).
  // home_hosted; a community overlay (cited from insider experts) is opt-in, never
  // auto-applied by type name. Repast is a somber after-funeral gathering.
  'The Cookout':        { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Fish Fry':           { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Card Party':         { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Sunday Dinner':      { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Day Party':          { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Regional seafood-boil hosted events (DMV crab feast + the boil family).
  'Crab Feast':         { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Crawfish Boil':      { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Low Country Boil':   { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // DMV community gatherings (largest Salvadoran community in the US; DC's U Street Ethiopian community).
  'Pupusa Gathering':         { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Ethiopian Coffee Ceremony':{ parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Repast':             { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Shiva lasts days, so its last day is asked for (audit 2.1).
  'Shiva':              { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback', multiDay: true },
  'Memorial dinner':    { parent: 'At-Home Gatherings', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Juneteenth Cookout': { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Kwanzaa Gathering':  { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Seasonal hosted holidays (authored 2026-08-21 off the seasonal-demand study:
  // Thanksgiving is the most-hosted US occasion, Halloween the largest fall event
  // by spending, NYE the midnight-anchored night — all home_hosted).
  'Thanksgiving Hosting':   { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  // Friendsgiving (11/15/2026, owner decision): its own type, split out of
  // Thanksgiving Hosting's potluck answer — see data/friendsgiving.js.
  'Friendsgiving':          { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  'Halloween Party':        { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
  "New Year's Eve Party":   { parent: 'Holidays & Heritage', solveFamily: 'home_gathering', family: 'home_hosted', shareFamily: 'fallback' },
};

// recordKind is a pure function of family.
const FAMILY_RECORD_KIND = {
  home_hosted: 'event',
  full_service: 'client',
  corporate: 'client',
  host_driven: 'client',
  travel_led: 'client',
};

// Explicit alias map — exact-string normalisation of the app's OTHER vocabularies
// (the create-event modal uses 'Corporate'/'Conference'; intake/public forms use
// 'Corporate Event'/'Conference / Summit'; legacy budget keys 'Corporate Retreat').
// Checked before the keyword pass. Targets are always canonical EVENT_TAXONOMY keys.
const TYPE_ALIASES = {
  'Corporate Event': 'Conference',
  'Corporate': 'Conference',
  'Conference / Summit': 'Conference',
  'Corporate Retreat': 'Team Retreat',
  'Gala': 'Fundraiser / Gala',
  'Gala / Fundraiser': 'Fundraiser / Gala',
  'Fundraiser': 'Fundraiser / Gala',
  'Birthday Party': 'Birthday',
  'Graduation Party': 'Graduation',
  'Training': 'Training / Workshop',
  'Workshop': 'Training / Workshop',
  // New At-Home Gatherings dropdown labels → nearest canonical home_hosted type,
  // so intake family / playbook / roster all resolve (no orphan canonical types).
  'Cocktail Party': 'Dinner Party',
  'Backyard BBQ': 'The Cookout',
  // Watch Party + Game Night are now CANONICAL (own playbooks); sports-watch
  // variants resolve to the Watch Party playbook.
  'Super Bowl Party': 'Watch Party',
  'Game Day Party': 'Watch Party',
  // Seasonal hosted holidays (2026-08-21): common short forms of the new canonical types.
  'Thanksgiving': 'Thanksgiving Hosting',
  'Thanksgiving Dinner': 'Thanksgiving Hosting',
  'Halloween': 'Halloween Party',
  // PTA / Booster (2026-08-21, W1.4): common host phrasings for the school
  // fundraiser. None collide with the gala aliases above ('Gala', 'Fundraiser',
  // 'Gala / Fundraiser'), which keep resolving to Fundraiser / Gala.
  'PTA Fundraiser': 'PTA / Booster Fundraiser',
  'PTA Event': 'PTA / Booster Fundraiser',
  'PTA Night': 'PTA / Booster Fundraiser',
  'School Fundraiser': 'PTA / Booster Fundraiser',
  'Booster Fundraiser': 'PTA / Booster Fundraiser',
  'Booster Event': 'PTA / Booster Fundraiser',
  'Spirit Night': 'PTA / Booster Fundraiser',
  'School Carnival': 'PTA / Booster Fundraiser',
  'Fall Festival': 'PTA / Booster Fundraiser',
  "New Year's Eve": "New Year's Eve Party",
  'NYE Party': "New Year's Eve Party",
};

// The SINGLE ordered keyword resolver — replaces the four independent regex blocks
// that lived in eventSolve.familyFor, App.intakeFamily, confidence.budgetFamilyForType,
// and categoryShares.getCategoryShares. Ordered specific → generic. Tested against the
// lower-cased raw string. Each entry resolves to a canonical type; family/shares/solve/
// roster all derive from that single decision. NEVER routes to the maximal family —
// the most generic tails land on Conference (corporate) or Birthday (host_driven).
// THE WORDS THAT SAY "AN EVENT" WITHOUT SAYING WHICH KIND.
//
// `get-together` is deliberately NOT here even though it reads generic: it is a
// REAL playbook type ("Get-Together"), so listing it made the parser hedge a
// type the host had named exactly — the same false hedge this mechanism exists
// to prevent, committed by the mechanism itself.
//
// Exported because smartParseEvent must strip exactly these to decide whether a
// resolved type was NAMED or merely caught by the fallback below. It kept its
// own private copy for one commit and immediately drifted: the day "the
// function" and "pull up" were added here, they started reporting `named` — the
// disclosure said a host had named their event type when the catch-all was the
// only thing holding it up. One list, one owner.
// "celebration of life" is a memorial, not a generic party word (audit lane B,
// 11/22/2026): stripping it left nothing, so a named repast read as a guess.
export const GENERIC_GATHERING_WORDS =
  /party|celebration(?!\s+of\s+life)|\bbash\b|soiree|fiesta|shindig|\bthe\s+function\b|\bkick\s*back\b|\bpull\s*up\b|\blink\s*-?\s*up\b/;

const KEYWORDS = [
  // ── Cultural / religious ceremonies (resolve to the nearest host model, flagged) ──
  [/bar\s*mitzvah|bat\s*mitzvah|b['’]?nai\s*mitzvah/, 'Sweet 16'],
  [/quincea|quince\b/, 'Quinceañera'],
  [/bris\b|brit\s*milah|baby\s*naming|naming\s*ceremony|christening|baptism|first\s*communion|confirmation\b(?!\s+(?:number|code|email|from))/, 'Baby Shower'],
  [/mehndi|sangeet|haldi|nikah|walima|baraat|\broka\b/, 'Wedding'],
  // KWANZAA HAS ITS OWN PLAYBOOK (audit lane B, 11/22/2026): it sat in the
  // line below and every "Kwanzaa gathering … for 20" was planned as a
  // birthday, named and at $630 a head. Only the exact type name reached it.
  [/kwanzaa/, 'Kwanzaa Gathering'],
  [/diwali|deepavali|\beid\b|lunar\s*new\s*year|\blny\b|\btet\b|seollal|holi\b|nowruz|hanukkah|lohri|onam|vaisakhi/, 'Birthday'],
  // ── On-trend + specific ceremonies (most specific first) ──
  [/bachelorette|hen\s*(do|party)/, 'Bachelorette Party'],
  [/bachelor\b|stag\b/, 'Bachelor Party'],
  [/proposal|will\s*you\s*marry/, 'Surprise Proposal'],
  [/gender\s*reveal|sex\s*reveal/, 'Gender Reveal'],
  // Whole words (live check, 11/19/2026): a bare /elope/ read "Envelope test
  // dinner", "Penelope's 30th" and "Antelope Valley" as elopements.
  [/\belop(?:e|ed|es|ing|ement|ements)\b|micro.?wedding|minimony/, 'Elopement'],
  [/destination\s*wedding/, 'Wedding'],
  // ── Couples trips (12/10/2026) — a trip for two, named as one, WHOLE WORDS.
  // Ahead of the group-trip rule and the generic travel line (which owned
  // "getaway" and "cruise" and sent them to Wellness Retreat). Only trips the
  // host says are for two or a couple: "couples trip/getaway/vacation/cruise",
  // "romantic [weekend] trip/getaway" (12/10/2026: "romantic weekend trip" fell
  // through to the parser's generic trip-with-days Group Trip), "anniversary trip/getaway/vacation/cruise",
  // "babymoon" and "trip for two". It does NOT take "anniversary dinner" or
  // any other anniversary (the Anniversary rule below), "honeymoon" (still the
  // wedding follow-up, Wellness Retreat), a bare "getaway" or "cruise", a
  // bachelor(ette) trip (matched earlier), or a trip with friends.
  [/\bcouples?['’]?s?\s*(?:trip|getaway|vacation|cruise|escape)\b|\bromantic\s*(?:(?:long\s+)?weekend\s+)?(?:trip|getaway|vacation|cruise|escape)\b|\banniversary\s*(?:weekend\s+)?(?:trip|getaway|vacation|cruise)\b|\bbabymoon\b|\b(?:trip|getaway|vacation|cruise)\s+for\s+(?:two|2)\b/, 'Couples Trip'],
  // ── Group trips (G61, 11/19/2026) — ahead of the corporate and at-home
  // blocks, so "brunch", "bbq", "the Masters" or "cooking class" inside a
  // trip sentence cannot take it, and ahead of the generic travel line, which
  // owned "girls trip" / "guys trip" until now and sent them to a playbook-less
  // Wellness Retreat. Named trips with friends only, WHOLE WORDS (the #178
  // lesson): "trip" alone is a common word, so a business trip, a field trip, a
  // road trip, a day trip and a school trip do not route here, and neither does
  // a "golf outing" (one afternoon) or a "girls' night". Bachelor/bachelorette
  // trips matched above and stay with their own playbooks.
  [/\b(?:girls?|girlfriends?|ladies|guys?|boys|buddies|bros)['’]?\s*(?:trip|getaway)\b|\bgolf\s*(?:trip|weekend|getaway|vacation)\b|\bfriends?['’]?\s*(?:trip|getaway|vacation)\b|\bgroup\s*(?:trip|vacation)\b|\btrip\s+with\s+(?:my\s+|the\s+|our\s+)?(?:friends|girls|guys|girlfriends|boys)\b/, 'Group Trip'],
  [/wellness|yoga|sound\s*bath|breathwork|meditation\s*retreat|spa\s*retreat/, 'Wellness Retreat'],
  [/sweet\s*16|sweet\s*sixteen/, 'Sweet 16'],
  [/baby\s*shower|baby\s*sprinkle|sip\s*(and|&)\s*see/, 'Baby Shower'],
  [/bridal\s*shower|wedding\s*shower/, 'Bridal Shower'],
  [/engagement/, 'Engagement Party'],
  [/vow\s*renewal/, 'Vow Renewal'],
  [/anniversary/, 'Anniversary'],
  [/graduation|grad\s*party/, 'Graduation'],
  [/retirement/, 'Retirement Party'],
  [/reunion/, 'Reunion'],
  // Juneteenth has its own playbook and no keyword reached it, so "Juneteenth
  // celebration at the park" was a birthday (audit lane B, 11/22/2026). After
  // reunion, so "Juneteenth cookout and family reunion" keeps the reunion first.
  [/juneteenth/, 'Juneteenth Cookout'],
  // ── Corporate ──
  [/board\s*meeting|\bboard\b|trustee|governance/, 'Board Meeting'],
  [/product\s*launch|launch\s*party|unveiling/, 'Product Launch'],
  [/town\s*hall|all.?hands/, 'Town Hall'],
  [/training|workshop|seminar|\bclass\b|bootcamp|masterclass/, 'Training / Workshop'],
  [/award|recognition\s*ceremony/, 'Award Ceremony'],
  [/client\s*(dinner|entertain|appreciation|event|reception)|business\s*dinner/, 'Client Dinner'],
  [/team\s*retreat|offsite|off-site|team\s*build|company\s*retreat|corporate\s*retreat/, 'Team Retreat'],
  [/holiday\s*party|company\s*party|staff\s*party|office\s*party/, 'Holiday Party'],
  [/conference|summit|kickoff|kick-off|\bsko\b|expo\b|trade\s*show|convention|symposium|\bforum\b/, 'Conference'],
  [/networking|mixer/, 'Networking Event'],
  // School fundraisers resolve BEFORE the generic gala rule — "school
  // fundraiser" and "booster club auction" belong to the parent-volunteer
  // playbook, not the ballroom one. (2026-08-21, W1.4)
  [/\bpta\b|\bptsa\b|\bpto\b|booster|spirit\s*night|school\s*(fundraiser|carnival|festival|fun\s*fair|auction)|fall\s*festival|fun\s*run\b|walk-?a-?thon|concession\s*(stand|season)/, 'PTA / Booster Fundraiser'],
  // A FISH FRY FUNDRAISER IS A FISH FRY (audit lane B, 11/22/2026): the gala
  // rule ran first and the church fish fry was offered a hotel ballroom. The
  // Fish Fry playbook already covers a plates-for-sale fundraiser.
  [/fish\s*fry/, 'Fish Fry'],
  [/gala|fundrais|benefit\b|auction|charity\b|donor\b/, 'Fundraiser / Gala'],
  // ── Casual / at-home gatherings ──
  // Seasonal hosted holidays (2026-08-21) resolve BEFORE the generic dinner-party
  // rule — "friendsgiving" used to land on Dinner Party and now belongs to the
  // authored Thanksgiving Hosting playbook (potluck model inside it).
  // Friendsgiving first (11/15/2026): it is its own type now, and the word
  // contains no "thanksgiving", but order it ahead anyway so a phrase naming both
  // ("Friendsgiving the Saturday before Thanksgiving") lands on the one the host named.
  [/friends-?\s*giving/, 'Friendsgiving'],
  [/thanksgiving|friendsgiving|turkey\s*day/, 'Thanksgiving Hosting'],
  [/halloween|trunk.?or.?treat/, 'Halloween Party'],
  [/new\s*year'?s?\s*(eve|party)|\bnye\b/, "New Year's Eve Party"],
  [/house\s*warming|housewarming/, 'Housewarming'],
  // BRUNCH IS A SIT-DOWN MEAL, NOT A COOKOUT (audit lane B, 11/22/2026): it sat
  // on the Get-Together line, whose playbook is a cookout, so Easter brunch
  // and Mother's Day brunch opened on "Host grills everything". It went to
  // Dinner Party then; since 12/12/2026 it is its own type (data/brunch.js),
  // ahead of the dinner-party rule so "brunch" never lands on a dinner.
  [/brunch/, 'Brunch'],
  // Named by its own two words (12/30/2026): it was saved as a Dinner Party.
  [/\bsunday\s+(?:family\s+)?dinner\b/, 'Sunday Dinner'],
  [/dinner\s*party|supper\s*club|welcome\s*dinner|rehearsal\s*dinner|tasting\s*menu/, 'Dinner Party'],
  // Named food-event playbooks resolve BEFORE the generic catch-all (CANON-TYPE-1):
  // "crab feast … in the backyard" is a Crab Feast — and `backyard` is a VENUE
  // word, not a type signal, so it no longer appears in any type regex (it let
  // an incidental venue mention hijack the whole resolution).
  [/crab\s*(feast|fest|boil)/, 'Crab Feast'],
  [/crawfish|crayfish|crawdad/, 'Crawfish Boil'],
  [/low.?country\s*boil|frogmore/, 'Low Country Boil'],
  [/cook.?out|\bbbq\b|barbecue|barbeque/, 'The Cookout'],
  // Game Night and Watch Party were both authored as their OWN canonical
  // playbooks (src/lib/playbooks/data/gameNight.js, watchParty.js;
  // registered in ALL_PLAYBOOKS) but stayed folded into the generic
  // Get-Together bucket below — the promotion to a real playbook never got
  // its own keyword carve-out. Host report 2026-09-13: "Chose game night
  // and it fed day party" (Get-Together, in this build). Must resolve
  // BEFORE the generic line since KEYWORDS matches in order, first wins.
  [/game\s*night/, 'Game Night'],
  [/watch\s*party/, 'Watch Party'],
  // Sports-watching signals that don't say "watch party" out loud (host
  // question 2026-09-13: "Do we have event for watching sports? Super Bowl
  // etc." — the Watch Party playbook already covers this by name in its own
  // header, but only "watch party" itself and the exact alias strings
  // 'Super Bowl Party'/'Game Day Party' resolved to it; "Super Bowl for 10
  // people", "the big game", "playoff game" all fell through — some to a
  // fragile HOST_TYPES-name substring fallback in smartParseEvent.js that
  // got lucky on "watching" (contains "watch") and unlucky on "Sunday"
  // (contains "day" → misread as Day Party), others straight into the
  // generic party/celebration catch below ('Birthday'). Must resolve before
  // that generic line since "Super Bowl party" contains the word "party".
  // "THE" IS NOT LOAD-BEARING (host seed, 2026-09-18). This required `the big
  // game`, so the host's own live text — "Big game this Sunday at 1 pm at 8100
  // Ryan Way" — fell straight through to the generic catch and came back a DAY
  // PARTY. That is the very fall-through this block exists to close, missed by
  // one article. A host does not type the sentence a regex expects, and the
  // article is exactly the kind of word that gets dropped at the start of a
  // sentence. `big game hunting` is excluded so the one common non-sports
  // sense of the phrase does not route a hunting trip to a Watch Party.
  [/super\s*bowl|\bplayoffs?\b|\bbig\s+game\b(?!\s+hunt)|march\s*madness|world\s*series|final\s*four|championship\s*game/, 'Watch Party'],
  // "Cover more sporting events than these 3" (host, 2026-09-13, after Super
  // Bowl/March Madness/World Series went in). One shared mechanic — a screen
  // everyone can see, food timed to a start whistle/tipoff/first pitch, drinks
  // in coolers — covers all of these, so they route to the SAME Watch Party
  // playbook rather than each getting a near-duplicate authored file (which
  // would also multiply the same citations across files — exactly what
  // researchPolicyCompliance.test.js's ratchet exists to catch). "Sweet
  // sixteen" is deliberately excluded — it already resolves to the Sweet 16
  // birthday milestone (line ~186) and that rule runs first; the basketball
  // round of the same name isn't worth breaking a real collision over.
  [/\bnfl\s*draft\b|\bnba\s*(finals?|draft)\b|stanley\s*cup|\bnhl\s*playoffs?\b|world\s*cup|champions\s*league|\bthe\s*masters\b|ryder\s*cup|kentucky\s*derby|daytona\s*500|indy(?:anapolis)?\s*500|\bwimbledon\b|\bfight\s*night\b|\bufc\b\s*\d*|\bppv\b|boxing\s*match|title\s*fight|\bolympics?\b|bowl\s*game|national\s*championship|\bcfp\b|(rose|sugar|orange|cotton|fiesta|peach)\s*bowl|wild\s*card\s*(game|weekend)?|conference\s*championship|\btailgate\b|elite\s*eight|draft\s*(day|night)|all-?star\s*game/, 'Watch Party'],
  [/get.?together|potluck|\bboil\b|happy\s*hour|cocktail\s*party|block\s*party|picnic/, 'Get-Together'],
  // ── Generic travel (after team retreat / wellness specifics) ──
  // "destination" alone is a MODIFIER on another event ("destination birthday",
  // "destination anniversary") — it must not hijack type resolution before
  // that other type's own regex gets a chance. Only "destination trip/getaway/
  // vacation" (no other real subject) resolves here; "destination wedding" is
  // its own earlier, more specific rule above.
  [/honeymoon|getaway|\bcruise\b|\bretreat\b|destination\s*(trip|getaway|vacation)\b/, 'Wellness Retreat'],
  // ── Generic celebrations (after specifics) ──
  [/wedding|nuptial|marriage|matrimony/, 'Wedding'],
  [/birthday|\bb.?day\b|milestone\s*birthday/, 'Birthday'],
  // ── Generic corporate fallback (clearly-corporate language) ──
  [/corporate|meeting|company|business|\bpanel\b|\bclient\b/, 'Conference'],
  // ── TWO PLAYBOOKS THAT COULD NOT BE REACHED BY THEIR OWN NAME ────────────
  // Found 2026-09-23 by a control asserting every playbook type resolves to
  // itself: "Card Party in Austin" and "Day Party in Austin" both fell through
  // to the generic catch below and came back BIRTHDAY. Both playbooks shipped;
  // neither could be asked for in the words a host would use.
  //
  // `\bday\s*party` is safe against the Sunday collision this file already
  // documents — "Sunday" has no word boundary before its "day", so \bday only
  // matches the standalone word. Must sit above the generic line, which would
  // otherwise swallow both on the word "party".
  //
  // The extra terms are the playbooks' OWN vocabulary, not invention. Card
  // Party's header defines it as "the African American card-table social built
  // around Spades and Bid Whist"; Day Party's calls it "the African American
  // afternoon 'grown folks' social". A host reaching for those words is naming
  // the playbook, not guessing at it.
  [/\bcard\s*party\b|\bspades\b|\bbid\s*whist\b/, 'Card Party'],
  [/\bday\s*party\b|\bgrown\s*folks?\b|\bgrown\s*(?:and|n|&)\s*sexy\b/, 'Day Party'],
  // ── Generic party fallback (host-driven, NOT maximal) ──
  //
  // "the function", "pull up", "linkup" and "get together" name that an event
  // IS happening without naming what KIND — which is exactly this line's job,
  // and exactly why smartParseEvent marks anything resolved here as
  // `typeBasis: 'generic'`. Before this they returned NO type at all, so a host
  // who wrote the way people actually text got an empty plan instead of a
  // correctable one.
  [GENERIC_GATHERING_WORDS, 'Birthday'],
];

// Cultural flag resolver — forward-looking metadata (Task 8). Keyed first off the
// canonical type's own `cultural` field, then a keyword pass on the raw name. Not yet
// consumed by the core engines; exposed so future cultural overlays read one source.
const CULTURAL_FLAGS = [
  [/bar\s*mitzvah|bat\s*mitzvah|b['’]?nai\s*mitzvah/, 'jewish-coming-of-age'],
  [/bris\b|brit\s*milah|hanukkah/, 'jewish'],
  [/quincea|quince\b/, 'latin'],
  [/diwali|deepavali|holi\b|lohri|onam|vaisakhi|mehndi|sangeet|haldi/, 'hindu'],
  [/\beid\b|ramadan|nikah|walima|henna\s*night/, 'islamic'],
  [/lunar\s*new\s*year|\blny\b|\btet\b|seollal/, 'lunar'],
  [/kwanzaa/, 'pan-african'],
  [/nowruz/, 'persian'],
  [/christening|baptism|first\s*communion|confirmation\b/, 'christian'],
];

// DAYS SHE NAMES THAT HAVE NO PLAN YET (owner, 12/30/2026: ask, never guess another party). Read from her sentence
// only; a stored type is untouched. `word` is how the day is said back to her.
const NO_PLAN_OCCASIONS = [
  [/\bbar\s*mitzvah\b/i, 'bar mitzvah'], [/\bbat\s*mitzvah\b/i, 'bat mitzvah'], [/\bb['’]?nai\s*mitzvah\b/i, 'b’nai mitzvah'],
  [/\bbris\b|\bbrit\s*milah\b/i, 'bris'], [/\b(?:baby\s*naming|naming\s*ceremony)\b/i, 'naming ceremony'],
  [/\bchristening\b/i, 'christening'], [/\bbaptism\b/i, 'baptism'], [/\b(?:first|1st)\s*(?:holy\s*)?communion\b/i, 'First Communion'],
  [/\bconfirmation\b(?!\s+(?:number|code|email|from))/i, 'confirmation'],
  [/\beid\b(?:\s+al[- ](?:fitr|adha))?/i, 'Eid'], [/\biftar\b/i, 'iftar'], [/\b(?:passover|seder)(?:\s+seder)?\b/i, 'Passover seder'],
  [/\bhanukkah\b|\bchanukah\b/i, 'Hanukkah'], [/\bdiwali\b|\bdeepavali\b/i, 'Diwali'], [/\bholi\b/i, 'Holi'],
  [/\blunar\s*new\s*year\b/i, 'Lunar New Year'], [/\bnowruz\b/i, 'Nowruz'], [/\beaster(?:\s+egg\s+hunt)?\b|\begg\s+hunt\b/i, 'Easter'],
  [/\bchristmas\b(?!\s+(?:party|dinner|brunch))/i, 'Christmas'],
  // An anniversary that is not a couple's: the couple's plan needs a couple.
  [/\b(?:\d+(?:st|nd|rd|th)?[\s-]+(?:years?\s+)?)?(?:(?:sobriety|sober|recovery|church(?:['’]s)?|pastor(?:al|['’]s)?|ministry|company|business|work|club|chapter|sorority|fraternity)\s+anniversary|anniversary\s+of\s+(?:(?:my|his|her|their|our|the)\s+)?(?:sobriety|recovery|church|company|business))\b/i, 'anniversary'],
];

/**
 * Resolve any raw type string to a canonical EVENT_TAXONOMY key, or null when
 * nothing matches. Order: exact canonical → exact alias → case-insensitive
 * canonical → keyword pass. null is meaningful: it signals "no recognised type"
 * so solve previews stay honest.
 */
// A MOURNING GATHERING IS NEVER GUESSED INTO A PARTY (owner, 12/30/2026: "Fix
// funerals first"). "Funeral for my dad" resolved to nothing, "life celebration"
// to Birthday. The words are lib/griefWords.mjs; the Repast plan is given only
// where it is that meal. Shiva, and a yahrzeit or memorial a year on, have their
// own (audit 2.1). Anything else gets no borrowed plan: a dinner if she said dinner, else her own pick. An occasion she
// named first ("Wedding with a memorial table") keeps its plan. null: not grief.
// These name the meal or the date, not another occasion.
const MEALS = new Set(['Dinner Party', 'Brunch', 'Get-Together', 'The Cookout', 'Fish Fry', 'Day Party', 'Anniversary']);
function griefGatheringFor(raw, said) {
  const hit = mourningIn(raw, said);
  if (!hit) return null;
  const t = String(raw || '').toLowerCase();
  // "Birthday for my mom, my dad passed away last year": the loss is not the occasion, wherever it is said.
  const before = (hit.onlyLoss ? t : t.slice(0, hit.index)).replace(new RegExp(GENERIC_GATHERING_WORDS.source, 'g'), ' ');
  if (KEYWORDS.some(([re, type]) => !MEALS.has(type) && re.test(before))) return null;
  return { type: laterMourningType(raw) || (isRepastText(raw, said) ? 'Repast' : /\b(?:dinner|supper)\b/.test(t) ? 'Dinner Party' : null) };
}

function resolveCanonicalType(raw, said) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (EVENT_TAXONOMY[s]) return s;
  if (TYPE_ALIASES[s]) return TYPE_ALIASES[s];
  const t = s.toLowerCase();
  for (const k in EVENT_TAXONOMY) { if (k.toLowerCase() === t) return k; }
  for (const k in TYPE_ALIASES)   { if (k.toLowerCase() === t) return TYPE_ALIASES[k]; }
  const grief = griefGatheringFor(s, said);
  if (grief) return grief.type;
  for (const [re, type] of KEYWORDS) { if (re.test(t)) return type; }
  return null;
}

// ── Per-axis accessors. Each derives from the one canonical resolution. ──

// 5-family axis — drives intake chrome AND budget per-head bands (one axis, was two).
// Unknown → safe middle 'host_driven', never the maximal family.
function intakeFamilyFor(raw) {
  const c = resolveCanonicalType(raw);
  return c ? EVENT_TAXONOMY[c].family : 'host_driven';
}
// Alias kept for the budget lib's historical name; SAME axis as intake by construction.
const budgetFamilyFor = intakeFamilyFor;

// 29-graph solve axis. Unknown → null (no fake preview; NEVER silently a wedding).
function solveFamilyFor(raw) {
  const c = resolveCanonicalType(raw);
  return c ? EVENT_TAXONOMY[c].solveFamily : null;
}

// 3-table budget-breakdown axis. Unknown → 'fallback' (generic, not maximal).
function budgetShareFamilyFor(raw) {
  const c = resolveCanonicalType(raw);
  return c ? EVENT_TAXONOMY[c].shareFamily : 'fallback';
}

// recordKind — 'event' (self-host) vs 'client' (professional engagement).
function recordKindFor(raw) {
  return FAMILY_RECORD_KIND[intakeFamilyFor(raw)] || 'client';
}

// Roster key — the canonical type IS the CURATED_VENDORS key. null when unrecognised
// (vendor lib then falls back to the budget-share label list).
function curatedRosterKeyFor(raw) {
  return resolveCanonicalType(raw);
}

// Cultural flag (forward-looking metadata). null when none applies.
function culturalFlagFor(raw) {
  const c = resolveCanonicalType(raw);
  if (c && EVENT_TAXONOMY[c].cultural) return EVENT_TAXONOMY[c].cultural;
  if (!raw) return null;
  const t = String(raw).toLowerCase();
  for (const [re, flag] of CULTURAL_FLAGS) { if (re.test(t)) return flag; }
  return null;
}

// ESM module (.mjs) — webpack/ESM surfaces import it (directly or via the engine),
// and node loads it as ESM for the validate/backtest/self-test scripts. It is .mjs,
// not .js, on purpose: CRA's babel marks every src/*.js as an ES module, so a CJS
// `module.exports = {…}` here is pulled into the production bundle's harmony scope and
// throws "ES Modules may not assign module.exports" at runtime. Real ESM exports avoid
// that entirely; .mjs keeps node treating it as ESM too (no package.json "type" flip).
export {
  EVENT_TAXONOMY,
  NO_PLAN_OCCASIONS,
  TYPE_ALIASES,
  FAMILY_RECORD_KIND,
  resolveCanonicalType,
  griefGatheringFor,
  intakeFamilyFor,
  budgetFamilyFor,
  solveFamilyFor,
  budgetShareFamilyFor,
  recordKindFor,
  curatedRosterKeyFor,
  culturalFlagFor,
};
