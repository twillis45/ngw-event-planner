// samplePlan — the ONE rule for which event ids are sample plans.
//
// Sample plans (src/data/sampleEvents*.js and the legacy CRA shell's seeds) are
// for looking around. They never reach the account: no row, no queued write, no
// message. The server refuses them too (backend/app/sample_events.py), and
// src/lib/__tests__/samplePlanIsOneRule.test.js reads that file and fails if
// the two lists differ.
//
// WHY LITERALS, NOT AN IMPORT OF THE DATA FILES: this module is read by
// welcomeGate and api/events at startup, and the data files are ~16k lines.
// The test imports every sample file and asserts each id matches, so the lists
// cannot drift from the data. Copy the list here ONCE; every reader calls
// isSampleEventId.
//
// WHY NOT A BLANKET 'ev-' PREFIX: the legacy shell mints REAL plans as 'ev-' +
// a 6-char uid(), and hostv2 copies a plan as 'ev-copy-<ts>'. Real shapes:
// 'cust-<ts>-<rand>', 'ev-copy-*', 'ev-<6 alnum>', UUIDs, and 'demoqa-*'
// (cloud-backed QA events; 'demo-' does not match 'demoqa-').

// ev-x-*   sampleEventsExtra.js, wandaGoldEvent.js, repastSampleEvent.js
// ev-dmv-* sampleEventsDMV.js
// ev-demo- sampleHostPlaybookDemo.js (ev-demo-dinner-party)
// demo-*   the CRA ?demo=1 seed (demo-jun)
export const SAMPLE_ID_PREFIXES = ['ev-x-', 'ev-dmv-', 'ev-demo-', 'demo-'];

// The legacy CRA shell's fixed seeds (src/App.js SEED_EVENT_IDS and ev-june).
export const SAMPLE_ID_EXACT = [
  'ev-wedding', 'ev-corp', 'ev-chaos', 'ev-board', 'ev-quince', 'ev-gala',
  'ev-sweet16', 'ev-shower', 'ev-conf', 'ev-msg', 'ev-june',
];

// What saveEvent returns for a sample id: nothing written, nothing queued.
export const SAMPLE_REFUSED = Object.freeze({ ok: false, queued: false, reason: 'sample' });

export function isSampleEventId(id) {
  if (typeof id !== 'string') return false;
  return SAMPLE_ID_EXACT.includes(id) || SAMPLE_ID_PREFIXES.some((p) => id.startsWith(p));
}
