// ─── WHERE A "GO FILL THIS IN" CTA LANDS (owner 12/13/2026: "the buttons and links go to where the field or input is with halo ring") ───
// routeSheet (HostShellV2) opens the right screen from resolveRoute(); this says which CONTROL on that screen the route is about, so one
// helper (focusLanding.js) can scroll it into view, move the keyboard focus to it and draw the halo. Keyed by what resolveRoute() returns
// ({kind, focus}), never by a screen's own state. Ordered: the first selector that is on screen wins (a date already set shows its edit row).
// A landing with no entry here is a screen that IS the target (a whole sheet or list, no single field): it is named in the sweep doc.
const T = {
  'date': ['[data-dt-key]', '[data-dt-row]'],
  'date:options': ['[data-dt-row]'],
  // The date page's two sheets: the chosen day or the first one that can be picked; the chosen hour.
  'date:day-sheet': ['[data-dt-daysheet] [data-dt-day].is-on', '[data-dt-daysheet] [data-dt-day]:not([disabled])'],
  'date:time-sheet': ['[data-dt-timesheet] [data-dt-hour][aria-pressed="true"]'],
  'rain': ['[data-rain-options] button'],
  'venue': ['input[data-venue-field]', '[data-vn-key]'],
  'guests:entry': ['input[aria-label="Number of guests"]', '#guests-entry-anchor input', '#guests-counting-anchor input'],
  // Hiring with nobody hired: the first role still open, on its Hire key (NeuHiring marks the lit role; the keys follow it in order).
  'vendors:vendor-add': ['[data-hr-role].is-lit [data-hr-hire]', '[data-hr-role]:not(.is-booked):not(.is-diy) [data-hr-hire]'],
  'budget': ['button[aria-label^="Budget $"]', 'input[aria-label*="budget" i]'],
  'stage:after:album': ['[aria-label="Photo album link"]'],
  'meaning:hashtag': ['[data-event-hashtag] input'],
  'about-place:parking': ['[data-place-note-edit] input'],
  'about-place:loadIn': ['[data-place-note-edit] input'],
  'about-place:contact': ['[data-place-note-edit] input'],
  'about-place:rules': ['[data-place-note-edit] input'],
};
export const landingKey = (r) => (r ? r.kind + (r.field && T[r.kind + ':' + r.field] ? ':' + r.field : '') + (r.focus != null && typeof r.focus === 'string' && T[r.kind + ':' + r.focus] ? ':' + r.focus : '') : '');
export const landingSelectors = (r) => {
  if (!r) return null;
  if (r.kind === 'stage:after') return r.focus === 'album' ? T['stage:after:album'] : null;
  // A step that is one hire names its role: that role's Hire key first, then the first open role.
  if (r.kind === 'vendors' && r.field === 'vendor-add' && r.role) return ['[data-hr-role="' + String(r.role).replace(/["\\]/g, '') + '"] [data-hr-hire]', ...T['vendors:vendor-add']];
  // A step that asks who brings one food group (drinks) lands on that group's first row (owner, 12/25/2026).
  if (r.kind === 'bringing' && r.group) return ['[data-food-section="bringing"] [data-bringer-group="' + String(r.group).replace(/["\\]/g, '') + '"]'];
  return T[landingKey(r)] || null;
};
export const LANDING_KEYS = Object.freeze(Object.keys(T));
