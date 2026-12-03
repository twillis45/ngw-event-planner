// ─── SENDING'S DOORS (Wave 2 group D; spec frozen 11/30/2026, owner-approved
// renders 12/1/2026: https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// Which Guests kit page an open sheet shows, if any. The kit owns Guests, its
// pages and, behind ?parts=new, the invite's old sheets: the design ("Invite
// page"), the check before it goes out, and "What went out". Each opens the
// kit page that already holds it, one home per feature (no duplicate
// surfaces). Without the flag, or on the old Guests sheet (?guests=old), the
// old sheets open as before. A sheet the kit opened "one tap down" (`legacy`)
// stays the old sheet.

const GUESTS_FOCUS_KIT = { entry: 'guests', questions: 'updates', updates: 'updates', photos: 'updates' };
const KIT_DOOR = { 'invite-design': 'invite-design', 'invite-check': 'invite', 'invite-sent': 'invite' };

/**
 * @param {object|null} sheet  the shell's open sheet ({ kind, page?, focus?, legacy? })
 * @param {object} o           { guestsKitOn, partsNew, peopleMode }
 * @returns {string|null}      'guests' | 'invite' | 'invite-design' | 'updates' | null
 */
export function kitPageForSheet(sheet, { guestsKitOn, partsNew, peopleMode } = {}) {
  if (!guestsKitOn || !sheet) return null;
  if (sheet.kind === 'guests-kit') return sheet.page || null;
  if (partsNew && !sheet.legacy && KIT_DOOR[sheet.kind]) return KIT_DOOR[sheet.kind];
  // The Guest list's focused doors (Guests path audit F-04 / F-05, 12/3/2026):
  // the count, questions and updates each have a kit page. (The invites block's
  // routes go through inviteDoorFor below.)
  if (partsNew && !sheet.legacy && !peopleMode && sheet.kind === 'guests' && GUESTS_FOCUS_KIT[sheet.focus]) return GUESTS_FOCUS_KIT[sheet.focus];
  // Messages folds into Updates and questions, its Everyone view (audit F-06;
  // owner 12/3/2026, option a; UX_12 §8a line 208).
  if (partsNew && !sheet.legacy && sheet.kind === 'messages') return 'updates';
  if (sheet.kind === 'guests' && !sheet.focus && !peopleMode) return 'guests';
  return null;
}

/** The kit sheet a door opens its page on: "What went out" opens Your invite with it up. */
// Every other invite door (inviteDoorFor below) names its sheet as `open`.
export const kitSheetForDoor = (sheet) => (sheet && sheet.kind === 'invite-sent' ? 'sent'
  : sheet && sheet.kind === 'guests-kit' ? sheet.open || null
  : sheet && sheet.kind === 'guests' && sheet.focus === 'photos' ? 'photos'
  : sheet && sheet.kind === 'messages' ? 'everyone' : null);

// ─── ONE INVITE PATH (owner report, 12/2/2026: "Old invite path showing up
// under parts=new") ──────────────────────────────────────────────────────────
// Under ?parts=new every way into the invite opens the kit: the send sheet
// ("Invite your guest list", the hero, Copy the invite), the words, the copy,
// the checklist / alert / Next-bar route to the invites block, and the nudge.
// The old draft sheet (InviteToTheList, NudgeTheList) and the old Guest list's
// invites block open only on the old path. One home per feature.
const INVITE_OPEN = { confirm: 'send', copy: 'copy', save: 'words' };

/**
 * @param {object} req  { draft: 'invite' | 'nudge' | other, mode?, sendsInvite? }
 *                      or { route: { kind, focus }, focusField } from the route dispatcher
 * @param {object} o    { guestsKitOn, partsNew }
 * @returns {object|null} the kit sheet to open, or null to keep the old door
 */
export function inviteDoorFor(req, { guestsKitOn, partsNew } = {}) {
  if (!guestsKitOn || !partsNew || !req) return null;
  const r = req.route;
  // 'guests-invites' is the invite itself (the checklist's "Open the invite",
  // the hero); 'guests-invites-<id>' is a note to everyone (alerts' "Draft
  // guest update", the day-before "Tell your guests"), whose kit home is Updates.
  if (r && r.kind === 'guests' && r.focus === 'invites') {
    const ff = String(req.focusField || 'guests-invites');
    return ff === 'guests-invites' ? { kind: 'guests-kit', page: 'invite', open: null } : { kind: 'guests-kit', page: 'updates', open: null };
  }
  if ((r && r.kind === 'guests' && r.focus === 'nudge') || req.draft === 'nudge') return { kind: 'guests-kit', page: 'guests', open: 'nudge' };
  if (req.draft !== 'invite') return null;
  const open = INVITE_OPEN[req.mode] || (req.sendsInvite ? 'send' : 'words');
  return { kind: 'guests-kit', page: 'invite', open };
}
