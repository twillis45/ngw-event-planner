// THE HELPING MARK'S WORDS (owner 12/19/2026, "Option 1"). Who is helping is NOT decided here: it is helperResponsibility's
// guestHelperRolesMap (the one read behind guestHelperRoles and the Helpers panel). This file only words what that read returns,
// so the token, the row, the key and the sheet say the same thing. A guest with no responsibility gets no mark.
// Bringing = every job is a dish (a food item with a name on it); anything else, or a mix, is Helping.
const labels = (roles) => (roles || []).map((r) => String(r.label || '').trim()).filter(Boolean);
const bringing = (roles) => roles.length > 0 && roles.every((r) => r.itemType === 'food');

/** "Bringing · Potato salad" / "Helping · Set up the tables, Potato salad"; '' when the guest has no job. */
export function helpingLine(roles) {
  const l = labels(roles);
  return l.length ? (bringing(roles) ? 'Bringing' : 'Helping') + ' · ' + l.join(', ') : '';
}

/** The words a screen reader adds to the token: "bringing Potato salad" / "helping with Set up the tables, Potato salad"; '' when none. */
export function helpingAria(roles) {
  const l = labels(roles);
  return l.length ? (bringing(roles) ? 'bringing ' : 'helping with ') + l.join(', ') : '';
}

/** Keeps the guests who have a job. `map` is guestHelperRolesMap(ev). */
export const helpingGuests = (guests, map) => (guests || []).filter((g) => g && g.id && map && (map.get(g.id) || []).length > 0);
