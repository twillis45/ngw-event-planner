// ─── THE STATUS WORDS, ONE SOURCE (owner standing rule 12/15/2026: "one answer, one source") ────────────────────────────
// Three states, each a word and a color token. The Calendar's key reads from here, and the plan tiles' status legend
// (branch neu-one-plan-list) should read from here too, so "amber" never means two things:
//   needs  amber  "Needs you"   something is waiting on you; a step whose day has passed is late, and late needs you
//   now    blue   "Next up"     where you are, or what is next
//   done   green  "Done"        finished (drawn pressed in on the plan tiles)
// `token` is the fill; `ring` is the edge that keeps a light visible on the pale plate (light: warnRing #B06400; in dark it
// is the light itself). Both are CSS custom properties set by theme.js from neuTokens.status, so no hex lives here.
export const STATUS = Object.freeze({
  needs: Object.freeze({ key: 'needs', word: 'Needs you', token: '--neu-status-needs', ring: '--neu-c-led-warn-ring' }),
  now: Object.freeze({ key: 'now', word: 'Next up', token: '--neu-status-now', ring: '--neu-status-now' }),
  done: Object.freeze({ key: 'done', word: 'Done', token: '--neu-status-done', ring: '--neu-status-done' }),
});

// What each mark on the Calendar's month grid means. `status` ties a mark to the shared state it shows; a mark with none
// (a step still due, "+N", today, the day) is structure, drawn in the plate's own ink.
export const CALENDAR_KEY = Object.freeze([
  { kind: 'late', status: 'needs', word: 'Late', says: STATUS.needs.word.toLowerCase() },
  { kind: 'due', status: null, word: 'Due', says: 'a step on its day' },
  { kind: 'more', status: null, word: '+N', says: 'more that day' },
  { kind: 'today', status: null, word: 'Today', says: 'the raised day' },
  { kind: 'day', status: null, word: 'The day', says: 'your event, ringed' },
]);
