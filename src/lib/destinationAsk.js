// ─── "IS ANYONE TRAVELING IN?" (owner 12/14/2026, lodging audit Q1, option B) ────────────────────────────────────
// A bachelor weekend, a bachelorette weekend and a reunion are the trips that most need a house, and a bare town
// ("in Nashville") is only a guess that it is a trip (smartParseEvent's 'place-named'), so they were saved as local
// with no lodging. For these three types: a town she typed IS the answer (yes, people travel), and with no town the
// create page asks once, in plain words. The answer is the one fact every plan already carries, `isDestination`, set
// through the create page's existing travel row (fIsDestination); nothing else decides it.
export const ASK_TRAVEL_TYPES = ['Bachelor Party', 'Bachelorette Party', 'Reunion'];
export const asksIfAnyoneTravels = (type) => ASK_TRAVEL_TYPES.includes(String(type || ''));
export const TRAVEL_QUESTION = 'Is anyone traveling in?';
