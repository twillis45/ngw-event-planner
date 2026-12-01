// ─── SENDING'S DOORS (Wave 2 group D; spec frozen 11/30/2026, owner-approved
// renders 12/1/2026: https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// Which Guests kit page an open sheet shows, if any. The kit owns Guests, its
// pages and, behind ?parts=new, the invite's old sheets: the design ("Invite
// page"), the check before it goes out, and "What went out". Each opens the
// kit page that already holds it, one home per feature (no duplicate
// surfaces). Without the flag, or on the old Guests sheet (?guests=old), the
// old sheets open as before. A sheet the kit opened "one tap down" (`legacy`)
// stays the old sheet.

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
  if (sheet.kind === 'guests' && !sheet.focus && !peopleMode) return 'guests';
  return null;
}

/** The kit sheet a door opens its page on: "What went out" opens Your invite with it up. */
export const kitSheetForDoor = (sheet) => (sheet && sheet.kind === 'invite-sent' ? 'sent' : null);
