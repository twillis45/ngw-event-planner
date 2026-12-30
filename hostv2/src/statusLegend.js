// ─── THE STATUS WORDS, ONE SOURCE (owner standing rule 12/15/2026: "one answer, one source") ────────────────────────────
// The status vocabulary: each state a word, a color name, a short note and a token. The Calendar's key (CALENDAR_KEY below)
// and the plan tiles' legend (PLAN_STATES in planDoors.js) both read from here, so "amber" never means two things:
//   needs  amber  the word "Needs you": something is waiting on you; a step whose day has passed is late, and late needs you
//   next   blue   what the plan does next
//   open   grey   still to do
//   said   grey   its word below: you told the app it is handled and nothing in the app checks it (P0-2 S2). Never green, never counted done; the engine's greenFrom (src/lib/statusBasis.js) returns this key
//   done   green  finished (a green dot on a tile that is raised like the rest: owner 12/15 10:27; only the SELECTED tile is carved)
// `token` is the fill; `ring` is the edge that keeps a light visible on the pale plate (light: warnRing #B06400; in dark it
// is the light itself). `ink` is the color of a status tile's ICON and COPY (neuTokens.status.ink; on only where neuTokens.status.inkOn says so). Both are CSS custom properties set by theme.js from neuTokens.status, so no hex lives here.
export const STATUS = Object.freeze({
  needs: Object.freeze({ key: 'needs', word: 'Needs you', color: 'amber', token: '--neu-status-needs', ring: '--neu-c-led-warn-ring', ink: '--neu-status-needs-ink' }),
  next: Object.freeze({ key: 'next', word: 'Next', color: 'blue', note: 'what the plan does next', token: '--neu-c-accent-ink', ring: '--neu-c-accent-ink', ink: '--neu-status-next-ink' }),
  open: Object.freeze({ key: 'open', word: 'Open', color: 'grey', note: 'still to do', token: null, ring: null, ink: '--neu-status-open-ink' }),
  said: Object.freeze({ key: 'said', word: 'Marked by you', color: 'grey', note: 'the app can\'t check it', token: null, ring: null, ink: '--neu-status-said-ink' }),
  done: Object.freeze({ key: 'done', word: 'Done', color: 'green', token: '--neu-status-done', ring: '--neu-status-done', ink: '--neu-status-done-ink' }),
});

// THE ONE STATE A PLAN TILE WEARS: its mark, its look and its word all come from this. A tile with something left before the day
// (`beforeDay`) needs you, whatever its own steps say (owner 12/30/2026: a green check stood over "Needs you").
export const tileState = (state, beforeDay) => (state && beforeDay ? 'now' : state);
// WHICH STATES A PLAN TILE SAYS IN SIGHT (owner 12/30/2026, "drop Open and Done"): the hollow ring and the check already say those two;
// every state keeps its spoken word. "Needs you" and a count of what is left add something, so they stay.
export const tileShowsWord = (state) => state === 'now';

// What each mark on the Calendar's month grid means. `status` ties a mark to the shared state it shows; a mark with none
// (a step still due, "+N", today, the day) is structure, drawn in the plate's own ink.
export const CALENDAR_KEY = Object.freeze([
  { kind: 'late', status: 'needs', word: 'Late', says: STATUS.needs.word.toLowerCase() },
  { kind: 'due', status: null, word: 'Due', says: 'a step on its day' },
  { kind: 'more', status: null, word: '+N', says: 'more that day' },
  { kind: 'today', status: null, word: 'Today', says: 'the raised day' },
  { kind: 'day', status: null, word: 'The day', says: 'your event, ringed' },
]);
