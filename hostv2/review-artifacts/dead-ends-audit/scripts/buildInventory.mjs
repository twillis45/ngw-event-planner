// ─── DEAD-ENDS ROUND 2, PHASE 1: THE DENOMINATOR, BUILT FROM SOURCE ──────────────────────────────────────────────────
// Reads the shell's registries (not a crawl) and writes data/inventory.json. Run from hostv2/: node review-artifacts/dead-ends-audit/scripts/buildInventory.mjs
// Every entry has a stable id, how it is reached, and what state it needs. `title` is what a host sees (the identity a crawl matches on).
// Four populations are counted SEPARATELY and never blended: screens (host surfaces), step targets (where a checklist button routes),
// guest-facing pages (public URLs), and shell states (not screens: load failure, calm, create). "unique" = unique id.
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = new URL('../../../', import.meta.url).pathname; // hostv2/
const R = (p) => readFileSync(ROOT + p, 'utf8');
const shell = R('src/HostShellV2.jsx');
const dir = R('../src/lib/sectionDirectory.js');
const targets = R('../src/lib/stepTarget.js');
const parts = R('src/PartsKitV2.jsx');
const guestsKit = R('src/GuestsKitV2.jsx');
const out = [];
const add = (e) => out.push(e);

// 1. The four places (SHELL_TABS).
for (const [id, title] of [['next', 'Next step'], ['plan', 'Your plan'], ['day', 'The Day'], ['after', 'After']])
  add({ id: 'tab:' + id, population: 'screen', kind: 'tab', title, match: { place: id }, reach: ['[data-shell-tab=' + id + '] / [data-shell-place=' + id + ']', 'palette'], needs: {}, source: 'HostShellV2.jsx SHELL_TABS' });

// 2. Sheet kinds: the title ternary at the sheet header (HostShellV2.jsx, id="sheet-title"). Titles that are computed are written out.
const kinds = [...new Set([...shell.matchAll(/sheet\.kind === '([a-z-]+)'/g)].map((m) => m[1]))];
const KIND_TITLE = { nav: 'Menu', 'shop-share': 'Share the list', 'shop-prices': 'Prices', 'invite-check': 'Before your invite goes out', 'invite-design': 'Invite page', 'invite-sent': 'What went out', date: 'Date & time', venue: 'Venue', sections: 'All sections', pass: 'The One-Event Pass', help: 'Feeling stuck?', ask: 'Ask No Guesswork', vendors: 'People you’re hiring', budget: 'Your money', food: 'Food, drinks & supplies', bringing: 'Food, drinks & supplies', foodplan: 'Food, drinks & supplies', tasks: 'Your checklist', draft: 'Written for you', decisions: 'Calls to make', space: 'Space, seats & helpers', seating: 'Who sits where', lodging: 'Travel & where you are staying', air: 'Getting here', ground: 'Getting around', costshare: 'Who pays for what', celebration: 'The dinner', days: 'Your days', split: 'Split the costs', family: 'Share with family', calendar: 'Calendar', remind: 'Reminders in your calendar', cohosts: 'Co-hosts', messages: 'Messages', risks: 'What could go wrong', rain: 'If it rains', calmer: 'A calmer order', 'shop-run': 'Send a run to a helper', crabs: 'The crab order', events: 'Your plans', meaning: 'Make it yours', qr: 'Scan to RSVP', sweep: 'Confirm every booking', thanks: 'The thank-you run', settings: 'You & settings' };
// Doors, and the state each needs (sectionDirectory.js conditions, read, not guessed).
const DOOR = { venue: {}, guests: {}, food: {}, budget: {}, vendors: {}, space: { notPair: true }, days: { multiDay: true }, seating: { notPair: true, notTrip: true }, tasks: {}, calendar: {}, decisions: {}, risks: {}, rain: { outdoor: true }, messages: {}, lodging: { travel: true }, air: { travel: true }, ground: { travel: true }, crabs: { crabEvent: true }, costshare: { travel: true }, split: { notTravel: true }, meaning: {}, family: {}, cohosts: {}, ask: {}, pass: {}, help: {}, settings: {} };
for (const k of kinds) {
  if (k === 'guests' || k === 'guests-kit') continue; // 'guests' is the default-title fallthrough (below); 'guests-kit' is the kit layer (guests-kit pages)
  const t = KIND_TITLE[k];
  if (!t) { add({ id: 'sheet:' + k, population: 'screen', kind: 'sheet', title: '(unmapped)', match: { sheetKind: k }, reach: ['unknown'], needs: {}, source: 'HostShellV2.jsx title ternary', note: 'kind has no title in my map' }); continue; }
  const door = Object.prototype.hasOwnProperty.call(DOOR, k) ? DOOR[k] : null;
  add({ id: 'sheet:' + k, population: 'screen', kind: 'sheet', title: t, match: { title: t }, reach: door ? ['Your plan row [data-yp-section=' + k + ']', 'rail [data-side-section=' + k + ']', 'palette'] : ['opened from inside another screen (setSheet({kind:\'' + k + '\'}))'], needs: door || { inside: true }, source: 'HostShellV2.jsx sheet.kind === \'' + k + '\'' });
}
add({ id: 'sheet:guests(default)', population: 'screen', kind: 'sheet', title: 'Guest list / People', match: { title: 'Guest list' }, reach: ['setSheet({kind:\'guests\'}) falls to the default title when no kit layer'], needs: {}, source: 'HostShellV2.jsx title ternary fallthrough' });
// Settings sections (neu look): NEU_SET_KEYS.
for (const m of shell.matchAll(/\{ k: '([a-z]+)', label: '([^']+)', icon:/g)) add({ id: 'settings:' + m[1], population: 'screen', kind: 'settings-section', title: m[2], match: { title: m[2] }, reach: ['You & settings, the raised key'], needs: { look: 'neu' }, source: 'HostShellV2.jsx NEU_SET_KEYS' });

// 3. Part pages (PartsKitV2 PART_TITLE) and guests-kit pages (GuestsKitV2 TITLE).
const PT = [...[...parts.matchAll(/export const PART_TITLE = \{([^}]+)\}/g)][0][1].matchAll(/(?:^|,)\s*([a-z]+):/g)].map((m) => m[1]);
const PART_LABEL = { food: 'Food, drinks & supplies', venue: 'Venue', money: 'Your money', vendors: 'People you’re hiring', calls: 'Calls to make', checklist: 'Your checklist', date: 'Date & time', space: 'Space, seats & helpers', seating: 'Who sits where', risks: 'What could go wrong', meaning: 'Make it yours' };
for (const k of PT) add({ id: 'part:' + k, population: 'screen', kind: 'part-page', title: PART_LABEL[k] || k, match: { partsKit: k }, reach: ['the same door as the sheet of that name (the kit draws it as a page)'], needs: {}, source: 'PartsKitV2.jsx PART_TITLE' });
const GT = guestsKit.match(/const TITLE = \{([^}]+)\}/)[1];
for (const m of GT.matchAll(/'?([a-z-]+)'?: '([^']+)'/g)) add({ id: 'guests-kit:' + m[1], population: 'screen', kind: 'guests-kit-page', title: m[2], match: { guestsKit: m[1] }, reach: ['Guests & invite door, then its rows'], needs: m[1].startsWith('invite') ? { notPair: true } : {}, source: 'GuestsKitV2.jsx TITLE' });

// 4. Overlays and standalone surfaces that are not sheet kinds (component files with role=dialog or their own page).
const OVER = [
  ['overlay:search', 'Search', 'SearchPalette.jsx', ['[data-shell-search] or Cmd-K or /']],
  ['overlay:calm-entry', 'Calm entry (neu)', 'NeuCalmEntry.jsx', ['first open of a plan in the neu look when calm']],
  ['overlay:calm-top', 'Quiet until ... / See what’s below', 'NeuCalmTop.jsx + HostShellV2.jsx .cp-look', ['Next step when nothing is due (listIsCalm and mayBeCalm)']],
  ['overlay:oaat', 'One at a time (shopping)', 'NeuOneAtATime.jsx', ['shopping list, "one at a time"']],
  ['overlay:round-two', 'Round two', 'NeuRoundTwo.jsx', ['after-event second round']],
  ['overlay:day-board', 'The day, stood up', 'NeuVpDay.jsx', ['The Day, neu look']],
  ['overlay:day-more', 'More for today', 'DayPage.jsx', ['The Day, "more"']],
  ['overlay:vendor-card', 'Vendor card (neu)', 'HostShellV2.jsx neu-vc-sheet', ['People you’re hiring, Hire']],
  ['overlay:vendor-more', 'More for <vendor> (menu)', 'HostShellV2.jsx:29880', ['vendor card, More']],
  ['overlay:receipt', 'Receipt sheet', 'ReceiptSheet.jsx', ['Your money, add a receipt']],
  ['overlay:item-sheet', 'Shopping item sheet', 'NeuItemSheet.jsx', ['shopping list row']],
  ['overlay:photo-viewer', 'Photo viewer', 'PhotoViewer.jsx / PhotoStrip.jsx', ['a plan photo']],
  ['overlay:invite-full', 'Invite design, full (neu)', 'NeuInviteDesign.jsx', ['Guests kit, Design your invite']],
  ['overlay:flights-filters', 'Flight filters', 'FlightsCockpit.jsx', ['Getting here, flights, Filters']],
  ['overlay:plans-switcher', 'Your plans (switcher)', 'PlanSwitcherSheet.jsx', ['plan name chevron']],
  ['overlay:whats-new', 'What’s new', 'WhatsNew.jsx', ['Settings, version']],
  ['overlay:calendar-reminders', 'Reminders in your calendar', 'RemindersSheet.jsx', ['Calendar, Keep it in your calendar']],
  ['overlay:shell-menu', 'Shell menu (drawer)', 'ShellMenuSheet.jsx', ['hamburger at 820 default look']],
  ['overlay:all-sections', 'All sections (index)', 'AllSectionsSheet.jsx', ['phone and tall iPad pill']],
  ['page:create', 'Create (what are we planning?)', 'CreatePage.jsx', ['Start my event, or New plan']],
  ['page:trip-flights', 'Flights page', 'TripFlights.jsx / FlightsCockpit.jsx', ['Getting here, Flights']],
  ['page:trip-bookings', 'Bookings', 'TripBookings.jsx', ['Bookings (trip vendors)']],
  ['page:lodging-cockpit', 'Go find some places (lodging cockpit)', 'LodgingCockpit.jsx (?demo=lodging)', ['Travel & where you are staying']],
  ['page:neu-wrapped', 'Wrapped (after)', 'NeuWrapped.jsx', ['After, a finished event']],
  ['page:neu-stuck', 'Feeling stuck (neu)', 'NeuStuck.jsx', ['Feeling stuck?']],
  ['page:neu-thanks-run', 'The thank-you run (neu)', 'NeuThanksRun.jsx', ['After']],
  ['page:neu-crab-order', 'The crab order (neu)', 'NeuCrabOrder.jsx', ['crab events']],
  ['page:pair-travelers', 'Travelers (pair)', 'PairTravelers.jsx', ['pair trips, Who’s going']],
  ['page:inline-day', 'The Day (page)', 'DayPage.jsx', ['The Day tab']],
  ['page:after', 'After (page)', 'AfterPage.jsx / NeuAfterPage.jsx', ['After tab']],
  ['page:neu-venue', 'Venue (neu page)', 'NeuVenuePage.jsx', ['Venue door in the neu look']],
  ['page:neu-date', 'Date page (neu)', 'NeuDatePage.jsx / DatePartPage.jsx', ['Date & time']],
  ['page:neu-calls', 'Calls (neu)', 'NeuCalls.jsx / CallsPartPage.jsx', ['Calls to make']],
  ['page:neu-hiring', 'People you’re hiring (neu)', 'NeuHiring.jsx', ['hiring door']],
  ['page:neu-seats', 'Seats (neu)', 'NeuSeats.jsx / SeatingPartPage.jsx', ['Who sits where']],
];
for (const [id, title, src, reach] of OVER) add({ id, population: 'screen', kind: id.split(':')[0], title, match: { title }, reach, needs: {}, source: src });

// 5. Shell states that are not screens but must be reached and judged: load failure, crash, splash, welcome, sign-in, empty/new, past.
for (const [id, title, src, reach, needs] of [
  ['state:load-failure', 'Couldn’t load — please refresh.', 'main.jsx data-app-failed=load', ['block the HostShellV2 chunk request'], { route: 'page.route on the shell chunk' }],
  ['state:crash', 'ErrorBoundary crash screen', 'ErrorBoundary.jsx data-app-failed=crash', ['throw inside a render'], { cannotDriveFromOutside: true }],
  ['state:splash', 'No Guesswork Events splash', 'HostShellV2.jsx splash', ['first load, ngw-v2-splash-seen unset'], {}],
  ['state:welcome', 'Welcome', 'HostShellV2.jsx ngw-welcomed', ['first load, ngw-welcomed unset'], {}],
  ['state:no-plan', 'No plan yet', 'HostShellV2.jsx', ['no saved events'], {}],
]) add({ id, population: 'state', kind: 'shell-state', title, match: { title }, reach, needs, source: src });

// 6. Guest-facing pages (public URLs; main.jsx routes).
for (const [id, title, src, reach, needs] of [
  ['guest:rsvp-invite', 'The invite (?rsvp=CODE)', 'InviteV2.jsx', ['?rsvp=CODE'], { api: 'GET invite by code (mock)' }],
  ['guest:invite-preview', 'Invite preview (?invite-preview=PLAN_ID)', 'main.jsx + InviteV2.jsx', ['?invite-preview=<saved plan id>'], { savedPlan: true }],
  ['guest:vendor-brief', 'Vendor brief (?vendor=TOKEN)', 'VendorBriefV2.jsx', ['?vendor=<legacy base64 snapshot or VB2 code>'], { token: true }],
  ['guest:helper', 'Helper link (?helper=CODE)', 'HelperLinkV2.jsx', ['?helper=CODE'], { api: 'GET helper by code (mock)' }],
  ['guest:family', 'Family view (?family=CODE)', 'FamilyViewV2.jsx', ['?family=CODE'], { api: 'GET family plan by code (mock)' }],
  ['guest:ask', 'Guest ask', 'GuestAskV2.jsx', ['inside the invite page'], { insideInvite: true }],
  ['guest:updates', 'Guest updates', 'GuestUpdatesV2.jsx', ['inside the invite page'], { insideInvite: true }],
  ['guest:photos', 'Guest photos', 'GuestPhotosV2.jsx', ['inside the invite page'], { insideInvite: true }],
]) add({ id, population: 'guest', kind: 'guest-page', title, match: { title }, reach, needs, source: src });

// 7. Step targets: where a checklist or Next-step button routes (src/lib/stepTarget.js STEP_TARGETS). A target is a ROUTE, not a screen.
const body = targets.slice(targets.indexOf('export const STEP_TARGETS'), targets.indexOf('// ── RISKS DECLARE'));
const seenT = new Set();
for (const m of body.matchAll(/^\s{2}'?([a-z-]+)'?: (?:null|\{\s*label: ([^,]+?),\s*(?:route|href))/gm)) {
  const k = m[1]; if (seenT.has(k) || k === 'none') continue; seenT.add(k);
  const label = (m[2] || '').replace(/^'|'$/g, '');
  const route = (body.slice(m.index, m.index + 400).match(/route: ([^\n]+?)(?:, editor|\s*\},?\s*$)/m) || [])[1] || '';
  add({ id: 'target:' + k, population: 'step-target', kind: 'step-target', title: label.startsWith('(') ? '(label from event)' : label, match: { label }, reach: ['a checklist step whose target is "' + k + '" (steps carry it), then its button'], needs: { planTypeWithStepUsingTarget: k }, route: route.slice(0, 120), source: 'src/lib/stepTarget.js' });
}
const doorKeys = Object.keys(DOOR);
const pop = {}; for (const e of out) pop[e.population] = (pop[e.population] || 0) + 1;
const unique = new Set(out.map((e) => e.id)).size;
writeFileSync(ROOT + 'review-artifacts/dead-ends-audit/data/inventory.json', JSON.stringify({ built: new Date().toISOString().slice(0, 10), note: 'Built from source by scripts/buildInventory.mjs. Populations are counted separately.', populations: pop, uniqueIds: unique, doorKeys, entries: out }, null, 1));
console.log(JSON.stringify({ populations: pop, uniqueIds: unique, sheetKinds: kinds.length, parts: PT.length, targets: seenT.size }));
