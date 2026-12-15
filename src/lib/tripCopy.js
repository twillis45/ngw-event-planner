// ─── THE SHARED COPY TABLE FOR A TRIP, BY KIND (owner 12/15/2026: "make sure copy is correct for each workflow, looking for leakage") ───
// Screens built for a party say "guests", "invite", "replies", "vendors you're hiring", "venue". On a trip those are travelers, nobody's invited, and the
// companies are bookings. The words live HERE, once, keyed by the kind of trip; a screen asks `tripWords(event)` and gets null for any other event (it keeps
// its own words). Fix a leak by adding its trip words here and reading them at the source, never by patching one string in one component.
// The banned and required terms the leak spec walks every screen for are one file: hostv2/e2e/tripCopyTerms.json.
const type = (ev) => String((ev && ev.type) || '');
/** 'pair' (a trip for two), 'group' (a trip with friends or couples), or null (not a trip). Same test as sectionDirectory.isTripType, kept import-free. */
export const tripKind = (ev) => (/couple/i.test(type(ev)) ? 'pair' : /trip/i.test(type(ev)) ? 'group' : null);

const COMMON = {
  placeNote: 'A name or a street address. Maps and the weather read from it.',
  wentEmpty: 'Nothing has gone out yet. Updates and what you send your bookings, co-hosts and helpers show here.',
  wentEmptyTo: 'Nothing has gone to travelers yet. Updates show here: to whom, how and when.',
  updatesNotReadySignIn: 'Sign in to post updates. Your plan comes with you.',
  updatesNotReadySaved: 'Updates need this plan saved to your account. Sign in from the current app first.',
  updatesNotReadyError: 'Not saved to your account yet, so updates can’t work yet. Try again in a moment.',
  askBlurb: 'Money, food, who’s going, weather, or what’s next — with the assumptions shown, and nothing made up.',
  owedRow: 'Owed on bookings',
  wentGuests: 'Travelers',
  planParts: 'Your plan has a few parts: the date, where you’re going, who’s going, the meals, and the rest. Tap one to open it.',
  vendorsNeed: 'Bookings you need', vendorsDetails: 'They have your details', vendorsConfirmed: 'Confirmed for the trip', owed: 'Owed on bookings',
  venuePlaceholder: 'For example: The Harbor Inn, or 12 Main St',
  passNothing: 'The companies you book pay us nothing — no lead fees, no pay-to-play placement, nothing baked into their quotes. That’s why the pass exists.',
  waitingBookings: 'bookings',
};
const WORDS = {
  pair: {
    ...COMMON,
    arriveAsk: 'What time do you arrive?',
    familySees: 'When and where, the day-by-day plan, the checklist, and what is booked.',
    familyWontSee: 'Traveler names or contact details, any money, or your notes.',
    costPoolNote: 'This sits beside your budget, not inside it — the pool never gets totaled up.',
  },
  group: {
    ...COMMON,
    arriveAsk: 'What time does everyone arrive?',
    familySees: 'When and where, who’s going, the day-by-day plan, the checklist, and what is booked.',
    familyWontSee: 'Traveler names or contact details, any money, or your notes.',
    costPoolNote: 'This sits beside your budget, not inside it — the pool never gets totaled up.',
  },
};
/** The "no name-by-name board" line under a headcount plan. A party switches to a guest list; a pair has only the two of them; a group trip lists who is going. */
export const noBoardNote = (ev, board, ask) => {
  const k = tripKind(ev);
  if (k === 'pair') return 'You’re planning for the two of you, so there’s no name-by-name ' + board + ' here.';
  return 'You’re planning by headcount, so there’s no name-by-name ' + board + ' here. Switch to ' + (k ? 'a list of who’s going' : 'a guest list') + ' when you want to track ' + ask + '.';
};
/** The trip's words for this event, or null when it is not a trip. */
export const tripWords = (ev) => { const k = tripKind(ev); return k ? WORDS[k] : null; };
/** `fallback` unless the event is a trip with its own word for `key`. */
export const tripWord = (ev, key, fallback) => { const w = tripWords(ev); return (w && w[key]) || fallback; };
