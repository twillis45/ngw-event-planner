// ─── THE REASONS A TEST MAY SKIP (12/4/2026) ─────────────────────────────────
//
// A skipped test tests nothing, and a run reports it as neither red nor green.
// After #417 two specs (whatItActuallyPriced, aStoreWithNoBar) skipped 120 of
// 120 on main: their probe looked for a button the new page no longer showed,
// found nothing, and called that "unconfigured bundle". Nothing went red.
//
// So a skip has to say why, and the why has to be one of the reasons below.
// The e2e reporter noSilentSkips.reporter.mjs fails the run on any skipped test
// whose skip description does not start with `[<reason>] `, a reason listed
// here. This list is meant to stay SHORT and to change only under review: a new
// entry is a new way for a test to pass by not running.
//
// What is deliberately NOT a reason:
//   - "the page has nothing to test" (no guest, fewer than six vendors, no
//     rows on this state). That is the silent kind. The test owns its data:
//     seed the state, or assert it is there, then test it.
//   - "unconfigured bundle". The store layer is configured exactly when
//     REACT_APP_API_BASE_URL is set (src/lib/storePrices.js), `npm run
//     e2e:build` always sets it, and e2eBuildGuard.mjs refuses any other
//     bundle before the first test. Inside this suite it can never be true,
//     so a skip that says so is always a probe that found nothing.
export const SKIP_REASONS = Object.freeze({
  // Decided by the project alone, before the page is read: its name, its
  // viewport, isMobile. Never by anything on the page or in the data.
  scope: 'runs only on the projects or viewports the behavior exists at',
  // A capture tool or a wider sweep that runs only when its env flag is set.
  'opt-in': 'a tool or a wider sweep that runs only when its env flag is set',
});

const TAG = /^\[([a-z][a-z-]*)\]\s/;

// The reason a skip description names, or null when it names none from the list.
export const skipReasonOf = (description) => {
  const m = TAG.exec(description || '');
  return m && Object.prototype.hasOwnProperty.call(SKIP_REASONS, m[1]) ? m[1] : null;
};
