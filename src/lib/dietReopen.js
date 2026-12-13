// ─── A REPLY REOPENS DIETARY NEEDS (canvas C24) ──────────────────────────────────
// What the food page says when a guest reports a need after Dietary needs was noted: who, what, and that the step is
// open again, with the needs already noted beside the new one. PURE. The rule for "unnoted" is lib/dietRows
// unnotedGuestNeeds; this only words it.
import { unnotedGuestNeeds, personNeeds, ALLERGY_TAGS } from './dietRows';

// "Shellfish" reads "Shellfish allergy"; "Nut allergy" and "Gluten-free" read as they are.
const label = (t) => (ALLERGY_TAGS.includes(t) && !/allergy$|free$/i.test(t) ? t + ' allergy' : t);
const lower = (t) => label(t).replace(/^./, (c) => c.toLowerCase());
const verb = (t) => (/allergy$/i.test(label(t)) ? 'has a ' + lower(t) : 'needs ' + lower(t));

/** { title, line, chips: [{ label, isNew }] } or null when no reported need is waiting to be noted. */
export function dietReopen(event) {
  const ev = event || {};
  if (!ev.dietaryNoted && !Array.isArray(ev.dietaryNotedTags)) return null;
  const fresh = unnotedGuestNeeds(ev);
  if (!fresh.length) return null;
  const who = {};
  for (const g of (Array.isArray(ev.guests) ? ev.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    for (const p of personNeeds(g)) for (const t of p.tags) if (fresh.includes(t)) (who[t] = who[t] || []).push(p.name);
  }
  const names = [...new Set(fresh.flatMap((t) => who[t] || []))];
  const one = fresh.length === 1 && names.length === 1 && names[0];
  const noted = (Array.isArray(ev.dietaryNotedTags) ? ev.dietaryNotedTags : []).filter((t) => !fresh.includes(t));
  return {
    title: one ? names[0] + ' ' + verb(fresh[0]) + '.' : (fresh.length > 1 ? fresh.length : names.length || 1) + ' new needs from replies.',
    line: 'Dietary needs was done. It’s open again until you note ' + (fresh.length > 1 || !one ? 'these' : 'this one') + '.',
    chips: [...noted.map((t) => ({ label: label(t), isNew: false })), ...fresh.map((t) => ({ label: label(t), isNew: true }))],
  };
}
