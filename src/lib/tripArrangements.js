// ─── A TRIP'S GROUND BOOKINGS AND ITS COVER (owner 12/15/2026) ─── PURE. What the host typed, saved on the plan; nothing looked up.
//   event.groundTransport.providers = [{ id, kind, name, confirmation, when, note, phone, email, website, address }]   (the shuttle call and the
//     airport note the Getting around sheet already keeps live beside it in the same object: spread, never replaced)
//   event.insurance = { name, policy, phone, email, website, address }
// Each company is read by lib/companyContacts (tripCompanies); this file owns only the bookings themselves.
const str = (v) => String(v == null ? '' : v).trim();

export const GROUND_KINDS = Object.freeze([
  { key: 'rental', label: 'Rental car' },
  { key: 'transfer', label: 'Shuttle or private transfer' },
  { key: 'train', label: 'Train or bus' },
  { key: 'rideshare', label: 'Rideshare or taxi', noCompany: true },   // no one to name: where and when (5.T)
  { key: 'parking', label: 'Parking' },
]);
export const groundKindLabel = (k) => (GROUND_KINDS.find((x) => x.key === k) || {}).label || 'Ride or rental';

export const groundBookings = (event) => {
  const gt = event && event.groundTransport && typeof event.groundTransport === 'object' ? event.groundTransport : {};
  return (Array.isArray(gt.providers) ? gt.providers : []).filter((p) => p && p.name);
};

let n = 0;
export const groundNeedsCompany = (kind) => !(GROUND_KINDS.find((x) => x.key === kind) || {}).noCompany;
export function addGround(event, { kind, name: given, confirmation = '', when = '', note = '' } = {}) {
  const name = str(given) || (groundNeedsCompany(kind) ? '' : groundKindLabel(kind));
  if (!name) return {};
  const gt = (event && event.groundTransport) || {};
  const id = 'gr' + Date.now().toString(36) + (n++).toString(36);
  const k = GROUND_KINDS.some((x) => x.key === kind) ? kind : 'rental';
  return { groundTransport: { ...gt, providers: [...(Array.isArray(gt.providers) ? gt.providers : []), { id, kind: k, name: str(name), confirmation: str(confirmation), when: str(when), note: str(note) }] } };
}
export function removeGround(event, id) {
  const gt = (event && event.groundTransport) || {};
  return { groundTransport: { ...gt, providers: (Array.isArray(gt.providers) ? gt.providers : []).filter((p) => p && p.id !== id) } };
}

export const insuranceOf = (event) => { const i = (event && event.insurance && typeof event.insurance === 'object') ? event.insurance : {}; return { ...i, name: str(i.name), policy: str(i.policy) }; };
export const insurancePatch = (event, patch) => ({ insurance: { ...((event && event.insurance) || {}), ...patch } });

/** What this section holds, of what a trip needs from it: a ground booking, and cover. */
export function arrangementLines(event) {
  const ground = groundBookings(event).length > 0;
  const cover = !!insuranceOf(event).name;
  return { ground, cover, done: (ground ? 1 : 0) + (cover ? 1 : 0), of: 2 };
}
