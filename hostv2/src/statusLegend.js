// ─── THE STATUS WORDS, ONE SOURCE (owner standing rule 12/15/2026: "one answer, one source") ────────────────────────────
// The status vocabulary: each state a word, a color name, a short note and a token. The Calendar's key (CALENDAR_KEY below)
// and the plan tiles' legend (PLAN_STATES in planDoors.js) both read from here, so "amber" never means two things:
//   needs  amber  the word "Needs you": something is waiting on you; a step whose day has passed is late, and late needs you
//   next   blue   what the plan does next
//   open   grey   still to do
//   done   green  finished (a green dot on a tile that is raised like the rest: owner 12/15 10:27; only the SELECTED tile is carved)
// `token` is the fill; `ring` is the edge that keeps a light visible on the pale plate (light: warnRing #B06400; in dark it
// is the light itself). `inkEdge` is the hairline a copy gets where its ink is under 4.5:1 on the plate; `ink` is the color of a status tile's ICON and COPY (neuTokens.status.ink; on only where neuTokens.status.inkOn says so). Both are CSS custom properties set by theme.js from neuTokens.status, so no hex lives here.
export const STATUS = Object.freeze({
  needs: Object.freeze({ key: 'needs', word: 'Needs you', color: 'amber', token: '--neu-status-needs', ring: '--neu-c-led-warn-ring', ink: '--neu-status-needs-ink', inkEdge: '--neu-status-needs-ink-edge' }),
  next: Object.freeze({ key: 'next', word: 'Next', color: 'blue', note: 'what the plan does next', token: '--neu-c-accent-ink', ring: '--neu-c-accent-ink', ink: '--neu-status-next-ink', inkEdge: '--neu-status-next-ink-edge' }),
  open: Object.freeze({ key: 'open', word: 'Open', color: 'grey', note: 'still to do', token: null, ring: null, ink: '--neu-status-open-ink', inkEdge: '--neu-status-open-ink-edge' }),
  done: Object.freeze({ key: 'done', word: 'Done', color: 'green', token: '--neu-status-done', ring: '--neu-status-done', ink: '--neu-status-done-ink', inkEdge: '--neu-status-done-ink-edge' }),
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
