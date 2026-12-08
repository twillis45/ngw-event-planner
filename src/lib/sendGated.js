// ─── THE SEND GATE, LOADED ONLY WHEN SOMETHING SENDS (PR #464, 12/4/2026) ───
// The API calls that send (commApi.createMessage, postAnnouncement,
// emailHelperJob) run the send gate first. Their modules also serve reads a
// guest's invite page makes (announcements.js is both the guest's updates and
// the host's post), and the gate itself reads the plan store, which carries
// the playbook corpus. Imported up front, it put that corpus in every guest's
// download (CI guestPayloadGate). So a sender imports THIS module: the
// refusal's type and a gateSend that loads the real gate (sendGate.js) on the
// first send. aSignedInHostIsToldTheRealCause sweeps that no sender, and no
// module a guest page uses, reaches sendGate statically.

// A refusal is a SendGated error carrying the verdict, so the caller says the
// gate's words, never a guess.
export class SendGated extends Error {
  constructor(verdict) { super(verdict.message); this.name = 'SendGated'; this.gate = verdict; }
}
export const isSendGated = (e) => !!(e && e.name === 'SendGated' && e.gate);

// What a second try can fix: the save was on its way, or the connection dropped.
export const GATE_RETRYABLE = new Set(['offline', 'unsaved', 'saving']);

/** Throws SendGated unless the plan `eventId` is in the account (sendGate.gateSend). */
export async function gateSend(eventId, deps = {}) {
  if (eventId == null) return;
  const gate = await import('./sendGate');
  return gate.gateSend(eventId, deps);
}
