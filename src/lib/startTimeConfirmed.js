// A LEAF, on purpose: the one reader of "has the host actually chosen this hour?". It imports nothing.
// It lives apart from startTime.js because startTime.js imports the playbook corpus, and a guest's
// invitation reads this fact (inviteGaps). guestPayloadGate.spec.mjs fails if the corpus rides the
// invite path; keep this file import-free so that stays true. startTime.js re-exports it, so every
// existing importer keeps working and there is still one definition.

/** Has the host actually chosen this hour, or is it still our default? */
export function startTimeIsConfirmed(event) {
  const ev = event || {};
  if (!String(ev.startTime || '').trim()) return false;
  return ev.startTimeSource !== 'derived';
}
