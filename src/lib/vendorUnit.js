// ONE READER OF A PLAYBOOK VENDOR ROW'S `costUnit` (batch 2 item 13, audit M6).
// Both estimators tested the exact string 'per guest', so 'guest' (Quinceañera's
// caterer read $18–45 in TOTAL), 'per person' and 'per guest per night' were
// priced flat. A leaf on purpose: it imports nothing.
//
// `guest`: the range is per head, so it multiplies by the guests.
// `per`: 'night' | 'day' | null — the range is also (or only) per night or day.
// 'per person styled' is people being styled (hair and makeup), never every
// guest, so it is not a guest unit.
export function vendorUnit(costUnit) {
  const u = String(costUnit || '').trim().toLowerCase();
  const per = /\bnight\b/.test(u) ? 'night' : /\bday\b/.test(u) ? 'day' : null;
  const guest = !/\bstyled\b/.test(u) && /\b(guest|person)\b/.test(u);
  return { guest, per };
}

/** How many nights or days a row's unit multiplies by. `nights` is the event's own; unknown (0) counts one, never a guessed span. */
export function unitSpan(per, nights) {
  const n = Math.max(0, Number(nights) || 0);
  if (per === 'night') return Math.max(1, n);
  if (per === 'day') return n + 1;
  return 1;
}
