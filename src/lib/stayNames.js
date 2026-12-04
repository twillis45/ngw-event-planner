// ─── EVERY RENTAL A GUEST CHOOSES FROM HAS A NAME OF ITS OWN (owner, 12/2/2026) ─
// "Invite has to pull better representation of choices." The invite asked
// "Where would you rather stay?" over four cards that each read "Airbnb
// listing": the link could not be read, so each rental kept the platform's
// generic label, and a guest had nothing to choose between. Before the invite
// goes out, each rental on it needs a name the host gave or the listing gave,
// not a generic one, and not one another rental already has.
//
// PURE. The guest's invite shows every row of event.lodgingOptions (InviteV2).
const GENERIC = [/^(airbnb|vrbo) listing$/i, /^option \d+$/i];
const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

/** The rentals still without a name of their own, each with its place (n, from 1) on the invite. */
export function unnamedStays(event) {
  const list = Array.isArray(event && event.lodgingOptions) ? event.lodgingOptions.filter(Boolean) : [];
  const seen = new Set();
  const out = [];
  list.forEach((o, i) => {
    const label = String(o.label || '').trim();
    const key = norm(label);
    const generic = !key || GENERIC.some((re) => re.test(key));
    if (generic || seen.has(key)) out.push({ id: String(o.id || `lodge-${i + 1}`), n: i + 1, url: String(o.url || ''), label });
    if (!generic) seen.add(key);
  });
  return out;
}

/** Whether `name`, typed for rental `id`, is a name of its own: real, and no other rental's. */
export function stayNameIsOwn(event, id, name) {
  const key = norm(name);
  if (!key || GENERIC.some((re) => re.test(key))) return false;
  const list = Array.isArray(event && event.lodgingOptions) ? event.lodgingOptions.filter(Boolean) : [];
  return !list.some((o, i) => String(o.id || `lodge-${i + 1}`) !== String(id) && norm(o.label) === key);
}
