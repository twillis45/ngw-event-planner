// ─── THE HELPER-ANSWER SEAM (11/15/2026) ─────────────────────────────────────
// The ONE function that decides whether a helper has answered. Today the only
// source is the host's own word, `event.helperConfirmed[itemId] === true`
// (written by the Helpers panel and the task row). When a helper link lets the
// helper answer for themselves, that answer is read HERE and nowhere else.
// Every reader goes through it: deriveHelperResponsibilities (the Helpers
// panel, the task rows, "Who's confirmed"), and the rentals list
// (playbookCapacity), where a confirmed helper's line is covered and leaves the
// estimate (owner ruling on D7, 12/5/2026). It lives on its own so the
// playbook engine can read it without importing helperResponsibility, which
// imports the engine. Returns 'handled' | 'confirmed' | 'assigned'. PURE.
const confirmMap = (ev) => (ev && ev.helperConfirmed && typeof ev.helperConfirmed === 'object') ? ev.helperConfirmed : {};

export function helperStatusFor(ev, itemId, done) {
  if (done) return 'handled';
  if (confirmMap(ev)[itemId] === true) return 'confirmed';
  return 'assigned';
}
