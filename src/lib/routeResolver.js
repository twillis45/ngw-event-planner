// ─── routeResolver — THE ROUTE→LANDING AUTHORITY ─────────────────────────────
//
// ENFORCEMENT-GAP-1 (2026-07-15). The surface registry (lib/surfaceRegistry.js)
// killed hand-wired attention with a raise() contract: a surface declares what
// it can raise, and every raise carries a `route`. But the ENFORCEMENT of that
// route — turning it into an actual sheet/stage landing — lived as a long
// if-ladder INSIDE the HostShellV2 component (routeSheet, ~2342). Nothing could
// execute that ladder outside the running React tree, so the CTA source-of-truth
// test validated routes against a HAND-SYNCED HOST_TABS/STATIC_ANCHORS mirror
// instead of against the code that actually routes. A mirror can drift from the
// code it mirrors — the exact bug-factory pattern the registry was built to kill,
// re-appearing one layer up. A registry route with a valid tab but a focusField
// routeSheet doesn't branch on (the wave-6 helpers 'space' bug) passed every test
// yet mis-landed live on a catch-all sheet.
//
// The fix: the decision half of routeSheet is now a PURE function here. routeSheet
// is a thin executor — it calls resolveRoute() and performs the side effects
// (setSheet / setStage / DOM focus) the descriptor names. The test imports the
// SAME resolveRoute and drives it with every route raiseAll() can emit. The gate
// is now executed, not mirrored: if a route stops landing row-level, a test that
// runs the real resolver fails — it cannot silently drift.
//
// ── The descriptor ───────────────────────────────────────────────────────────
// resolveRoute(route) → { kind, focus, vendorSection?, anchor? } | null
//
//   kind         a sheet kind ('vendors','seating','budget','guests','food',
//                'rain','crabs','ground','air','lodging','space','tasks',
//                'costshare','split','meaning','messages','helpers',
//                'risks','decisions') OR a stage landing ('stage:plan',
//                'stage:day', 'stage:after') — the surfaces whose target is a
//                full-screen stage, not a sheet (the plan editor, the day-of run
//                of show, the wrap-up).
//   focus        the row/section the sheet opens on (a vendorId, guestId,
//                riskId, decisionId, taskId, a food row id, or a named section
//                like 'deadline' / 'riders' / 'diet'), or null when the sheet
//                itself IS the target (a single-purpose sheet: rain, crabs,
//                space) or the surface has no row concept (budget, guests).
//   vendorSection 'payment' | 'documents' | null — the sub-section of an open
//                vendor card a money/insurance route lands on.
//   anchor       for stage landings, the aria-label of the input to scroll to
//                and focus ('Event date' / 'Venue').
//
//   null         no branch matched — an unroutable route. routeSheet returns
//                false and the caller falls back honestly (a truthful toast,
//                never a pretend landing). A raiseAll route resolving to null is
//                the dead-CTA failure this module exists to make impossible to
//                ship silently.
//
// EVERY branch below is a verbatim port of a routeSheet branch, in the SAME
// ORDER (order is load-bearing — /^air/ must beat the tab:'Travel' lodging catch,
// 'event-date' must beat the tab:'Event Details' venue catch, 'space' must beat
// tab:'Planning'). Behavior for every correct route is unchanged.

export function resolveRoute(route) {
  // Accept focusField-only routes (rain-plan, crab-plan, ground/air/lodging,
  // caprow, fp-diet, space all resolve on focusField alone). No tab AND no
  // focusField is not a route.
  if (!route || (!route.tab && !route.focusField)) return null;
  const ff = String(route.focusField || '');
  const gid = route.guestId != null ? route.guestId : null;

  // Vendors — the card opens on the vendor row; a money/insurance route also
  // names the sub-section it lands on (payment / documents).
  if (route.tab === 'Vendors') {
    // vendorAccountability's promise routes name their section as `section`
    // (not `vendorSection`) — honor both spellings so "review open promises"
    // lands on the promises block, not the card top (Up-Next #5, route audit).
    const vs = route.vendorSection || (route.section === 'promises' ? 'promises' : null);
    // No vendor yet: the add-a-vendor ask (firstUndoneVendorRoute) opens Hiring and names its field, so the landing finds the first role
    // to hire. `field` rides beside `focus`, never in it: a focus turns the part page into the old vendor sheet.
    if (!route.vendorId && ff === 'vendor-add') return { kind: 'vendors', focus: null, vendorSection: vs, field: 'vendor-add', ...(route.vendorRole ? { role: String(route.vendorRole) } : {}) };
    return { kind: 'vendors', focus: route.vendorId || null, vendorSection: vs };
  }
  // Seating — the exact guest row when the route names one.
  if (route.tab === 'Seating' || /^seat/.test(ff)) {
    return { kind: 'seating', focus: gid };
  }
  // Budget / Guests — whole-surface sheets, no row concept.
  // Sponsors (owner pick B, 11/21/2026): Your money, on "Money coming in · sponsors".
  if (ff === 'budget-sponsors') return { kind: 'budget', focus: 'sponsors' };
  if (route.tab === 'Budget' || ff === 'budget') return { kind: 'budget', focus: null };
  // Guests row-level landings (Up-Next #4, 2026-07-22): the count entry and the
  // invites block are real anchors now — the whole-sheet catch below kept
  // dropping the focus these emitters promise (6+ sites across 5 files).
  if (ff === 'guests-entry') return { kind: 'guests', focus: 'entry' };
  if (/^guests-invites/.test(ff)) return { kind: 'guests', focus: 'invites' };
  // The nudge (owner ruling, 11/20/2026): the board's reply-by row and the
  // chase step land on the one action, "Nudge the N who haven't answered".
  if (ff === 'rsvp-nudge') return { kind: 'guests', focus: 'nudge' };
  // Updates to everyone (11/21/2026): a short note for the whole group, posted
  // on every guest's invite, lands on that box in the Guest list.
  if (ff === 'guests-updates') return { kind: 'guests', focus: 'updates' };
  // The day's details to guests (the Calendar's suggested send): "Send the details"' own draft.
  if (ff === 'draft-guest-brief') return { kind: 'draft', focus: 'guest-brief' };
  if (route.tab === 'Guests') return { kind: 'guests', focus: null };
  // Who brings a dish (owner's iPad, 11/21/2026): the Bringing tab of the
  // spread, on that dish's row when the route names one. Before the food catch.
  if (ff === 'bringing') return { kind: 'bringing', focus: null, ...(route.group ? { group: route.group } : {}) };
  if (/^bringing-.+$/.test(ff)) return { kind: 'bringing', focus: ff.slice('bringing-'.length) };
  // Food — a foodFocus id or a foodrow- focusField lands on the exact line.
  if (route.tab === 'Planning' && (route.foodFocus || /food/i.test(ff))) {
    const rowId = /^foodrow-(.+)$/.exec(ff);
    return { kind: 'food', focus: route.foodFocus || (rowId ? rowId[1] : null) };
  }
  if (ff === 'rain-plan') return { kind: 'rain', focus: null };
  if (ff === 'crab-plan') return { kind: 'crabs', focus: null };
  // Ground rides — a guest's ride-board row, or the riders who still need a way.
  if (/^ground/.test(ff)) {
    return { kind: 'ground', focus: gid != null ? gid : (ff === 'ground-riders' ? 'riders' : null) };
  }
  // Air — a guest's arrivals-board row, or the airports card itself.
  if (/^air/.test(ff)) {
    return { kind: 'air', focus: gid };
  }
  // Who pays for what. MUST branch before the tab:'Travel' lodging catch below,
  // which would otherwise swallow it — a dues route landing the host on "Where
  // everyone stays" is the silent mis-landing this module exists to prevent.
  // Single-purpose sheet, so focus is null.
  if (/^costshare/.test(ff)) return { kind: 'costshare', focus: null };
  // Split the costs (11/21/2026): who paid, who owes whom, each person's share.
  // Before the tab:'Travel' catch for the same reason as the line above.
  if (ff === 'cost-split') return { kind: 'split', focus: null };
  // Lodging — a guest's roster row, the deadline card, or the stay card itself.
  if (route.tab === 'Travel' || /^lodging/.test(ff)) {
    return { kind: 'lodging', focus: gid != null ? gid : (ff === 'lodging-deadline' ? 'deadline' : ff === 'lodging-rooms' ? 'rooms' : null) };
  }
  if (/^fp-(diet|allergy)/.test(ff)) return { kind: 'food', focus: 'diet' };
  // Capacity / helper-supply rows both render on the space sheet. /^space MUST
  // branch before tab:'Planning' below (the wave-6 helpers 'space' bug: it fell
  // through to the Planning checklist catch-all — the wrong sheet entirely).
  if (/^caprow-/.test(ff)) return { kind: 'space', focus: 'bring' };
  // cap-hero-<id> (day-before "still to get / supplies", "return the rentals") is
  // the capacity/supplies surface = the space sheet. Without this it fell through
  // to the tab:'Planning' tasks catch below — the wrong sheet (audit 2026-07-21).
  if (/^cap-hero/.test(ff)) return { kind: 'space', focus: 'bring' };
  // The borrowed list (owner pick B, 11/21/2026): Space, on "Borrowed · N of M back".
  if (ff === 'space-borrowed') return { kind: 'space', focus: 'borrowed' };
  // Your days is its own sheet (owner, 11/21/2026): the trip's meal steps.
  if (ff === 'your-days') return { kind: 'days' };
  // The celebration dinner's own sheet (its night step opens it).
  if (ff === 'dinner') return { kind: 'celebration' };
  // HELPERS (owner 12/19/2026): who is helping is its own screen. focus `helpers` is the whole screen, `helper-<id>` one person on it. Before /^space/.
  if (ff === 'helpers' || /^helper-/.test(ff)) return { kind: 'helpers', focus: ff === 'helpers' ? null : ff.slice('helper-'.length) };
  // One piece of gear (a helper's job for it): the Gear screen, on that item.
  if (/^space-item-/.test(ff)) return { kind: 'space', focus: 'item:' + ff.slice('space-item-'.length) };
  if (/^space/.test(ff)) return { kind: 'space', focus: null };
  // Set-the-date foundation MUST branch before the tab:'Event Details' venue
  // catch-all below, else the #1 onboarding foundation scrolls to Venue instead
  // of the date (host-reported wrong-field routing).
  // The date poll (owner pick B, 11/21/2026): Date & time, on "Dates to offer".
  if (ff === 'date-options') return { kind: 'date', focus: 'options' };
  if (ff === 'event-date' || ff === 'event-start') {
    // Both routes open the existing Date & time sheet. An off-hero row cannot
    // rely on the hero having mounted its inline input.
    return { kind: 'date', focus: null };
  }
  // Place-note fields (parking / load-in / venue contact / house rules) live on
  // Venue's About the place (12/28/2026); they were the SPACE sheet's place rows, each with its own inline note editor — not the
  // Venue anchor the Event-Details catch below would hit. Without this branch the
  // weather / placeIntelligence / returnNarration routes promised the parking
  // note and landed at the venue top with the field dropped (audit 2026-07-22;
  // same PLACE_TARGETS vocabulary as lib/placeIntelligence.js).
  const PLACE_NOTE_FOCUS = { 'parking-notes': 'parking', 'loadin-notes': 'loadIn', 'venue-contact': 'contact', 'house-rules': 'rules' };
  if (PLACE_NOTE_FOCUS[ff]) return { kind: 'about-place', focus: PLACE_NOTE_FOCUS[ff] };
  if (/^place-question-/.test(ff)) {
    return { kind: 'stage:plan', focus: ff.slice('place-question-'.length), anchor: ff };
  }
  if (ff === 'event-venue' || route.tab === 'Event Details') {
    return { kind: 'venue', focus: null };
  }
  // "Open what to settle" (planHeroCopy) means the decisions surface, not the
  // checklist. Without this, host-decisions rides tab:'Planning' into the tasks
  // catch below — the wrong sheet (audit 2026-07-21).
  if (ff === 'host-decisions') return { kind: 'decisions', focus: null };
  // The invite recap's album link, on the After stage (owner pick, 11/21/2026):
  // the album rows open After and focus the "Photo album link" field.
  // Make it yours on the event hashtag (11/21/2026).
  if (ff === 'meaning-hashtag') return { kind: 'meaning', focus: 'hashtag' };
  if (ff === 'after-album') return { kind: 'stage:after', focus: 'album', anchor: 'Photo album link' };
  // The gift log (owner pick A, 11/21/2026): After, on Thank-yous & gifts.
  if (ff === 'after-gifts') return { kind: 'stage:after', focus: 'gifts' };
  // A drafted note (owner pick, 11/21/2026): the draft sheet, opened on the
  // named builder. Today one: the Group Trip's trip details.
  if (ff === 'draft-trip-details') return { kind: 'draft', focus: 'trip-details' };
  // The sponsor ask (owner pick, 11/21/2026), on the same draft sheet.
  if (ff === 'draft-sponsor-ask') return { kind: 'draft', focus: 'sponsor-ask' };
  // The reconfirm sweep, opened for every booking (owner pick, 11/21/2026):
  // the stay's row first, then each booked vendor.
  if (ff === 'reconfirm-sweep') return { kind: 'sweep', focus: 'bookings' };
  if (route.tab === 'Planning Tasks' || route.tab === 'Timeline' || route.tab === 'Planning') {
    return { kind: 'tasks', focus: route.taskId || null };
  }
  if (route.tab === 'Risks') return { kind: 'risks', focus: route.riskId || null };
  if (route.tab === 'Decisions') return { kind: 'decisions', focus: route.decisionId || route.taskId || null };
  // The day-of run of show lives on the Day stage, not a sheet.
  if (route.tab === 'Event Day Schedule' || /^ros-/.test(ff)) {
    return { kind: 'stage:day', focus: null };
  }
  // Communication → the Messages sheet (owner, 11/20/2026): the read-only
  // timeline of what went out. It was unroutable while V2 had no such surface.
  // A route that names ONE message (`commId`) is a "Reply to …" — the engine's
  // inbound-message action (CommandCenter tier 6, primaryCta 'Reply'). The
  // sheet cannot reply and does not even hold inbound messages, so that route
  // stays unroutable: the caller's truthful "Not wired here yet" toast and the
  // "in the full app" tag stand, rather than a Reply landing on a read-only
  // view (coordinator ruling, 11/20/2026).
  if (route.tab === 'Communication') return route.commId ? null : { kind: 'messages', focus: null };
  return null;
}

// The tabs resolveRoute branches on. Consumed by ctaSourceOfTruth so its tab
// allow-list for the routeSheet-owned surfaces is DERIVED from the resolver, not
// hand-mirrored. routeExecution.test.js asserts every tab here actually resolves
// (binding this constant to the function — neither can drift from the other).
export const ROUTESHEET_TABS = Object.freeze([
  'Vendors', 'Seating', 'Budget', 'Guests', 'Planning', 'Travel',
  'Event Details', 'Planning Tasks', 'Timeline', 'Risks', 'Decisions',
  'Event Day Schedule', 'Communication',
]);

// Date and venue sheets are dedicated editors; unlike a general food sheet,
// opening either is already a control landing and needs no row anchor.
export function routeHasControl(resolved) {
  return !!(resolved && (resolved.anchor || resolved.focus || ['date', 'venue'].includes(resolved.kind)));
}
