// ─── A REPLY REOPENS DIETARY NEEDS (canvas C24) ──────────────────────────────────
// What the food page says when a guest reports a need after Dietary needs was noted: who, what, and that the step is
// open again, with the needs already noted beside the new one. PURE. The rule for "unnoted" is lib/dietRows
// unnotedGuestNeeds; this only words it.
import { unnotedGuestNeeds, personNeeds, isAllergyTag, OTHER_ALLERGY, otherAllergyName, needLabel, needLabelLower, anyDietFlagged, allergyChoicesOf, guestNeedCounts, declaredAllergens, callsAllergy, dietTagsFor, CELIAC_TAG } from './dietRows';
import { itemDietaryFlags, DIET_KEYWORD_KEYS, dietaryNoted } from './playbooks';
import { bringingRows } from './foodBringing';

// "Shellfish" reads "Shellfish allergy"; "Nut allergy" and "Gluten-free" read as they are.
const isOther = (t) => String(t).startsWith(OTHER_ALLERGY + ': ');
const verb = (t, d) => (isOther(t) ? 'reported ' + needLabelLower(t, d) : /allergy$/i.test(needLabel(t)) ? 'has a ' + needLabelLower(t) : 'needs ' + needLabelLower(t));

// What each need is called in "nothing with ...". A need not named here makes no claim about the menu.
const THING = { 'Nut allergy': 'nuts', Shellfish: 'shellfish', 'Gluten-free': 'gluten', 'Egg allergy': 'egg', 'Soy allergy': 'soy', 'Sesame allergy': 'sesame', 'Fish allergy': 'fish', 'Dairy-free': 'dairy', 'Milk allergy': 'dairy' };
const joinNames = (xs) => (xs.length <= 2 ? xs.join(' and ') : xs.slice(0, 2).join(', ') + ' and ' + (xs.length - 2) + ' more');

// A reply longer than this is not quoted in the headline: the chip below holds the words, so the card says them once (owner,
// 12/26/2026). 40 is the length every label was cut at before.
const HEADLINE_REPLY_MAX = 40;

/** The board's two rows (C24): what on the menu the new need touches, and how many dishes guests bring. `fp` is the food plan (its list). */
function reopenRows(fresh, fp) {
  const list = fp && Array.isArray(fp.list) ? fp.list : null;
  if (!list) return [];
  const rows = [];
  // the host's own dishes, as the plan lists them: a skipped dish is not served, a friend's dish is not the host's to check
  const mine = list.filter((i) => i && i.item && !i.skipped && !i.broughtByCommunity);
  const checkable = fresh.length > 0 && fresh.every((t) => THING[t] && DIET_KEYWORD_KEYS.includes(t));
  if (checkable) {
    const hit = mine.filter((i) => fresh.some((t) => itemDietaryFlags(i.item, [t]).length)).map((i) => i.short || i.item);
    // An ALLERGY is never given an all-clear: matching dish NAMES cannot see a sauce, a hidden ingredient or cross-contact (owner 12/13).
  const allergic = fresh.some((t) => isAllergyTag(t));
  const things = fresh.map((t) => THING[t]).join(' or ');
  rows.push({ label: 'On your menu', value: hit.length ? 'check ' + joinNames(hit) : allergic ? 'no dish name says ' + things + ' · read the labels' : 'nothing with ' + things });
  }
  const bring = bringingRows(fp).length;
  if (bring > 0) rows.push({ label: 'Dishes guests bring', value: bring + ' · ask them' });
  return rows;
}

/** The board's footnote and "Tell the N bringers" key: only when guests bring dishes. The draft names the need, never the guest; a reply the list cannot name is quoted in full. */
function tellOf(fresh, fp, said_, declared) {
  const n = bringingRows(fp).length;
  if (!n) return { tell: null, foot: null };
  // The draft carries the guest's FULL words for a reply the list cannot name (never the trimmed label, which can cut the allergen off); a footnote that says so.
  const said = fresh.some(isOther);
  const needs = fresh.map((t) => (isOther(t) && said_ && said_[t] ? '“' + said_[t] + '”' : needLabelLower(t, declared))).join(' and ');
  return {
    tell: { count: n, text: 'Heads up for the food: a guest coming ' + (said ? 'wrote ' : 'needs ') + needs + '. Please check what you’re bringing and let me know if anything has it.' },
    foot: said ? 'Their words are included. Bringers aren’t told unless you send it.' : 'Their words, as they wrote them, stay on this page. Bringers aren’t told unless you send it.',
  };
}

/** { title, line, chips: [{ label, isNew }], rows: [{ label, value }] } or null when no reported need is waiting to be noted. */
export function dietReopen(event, fp) {
  const ev = event || {};
  // A pick on the Allergies call is a record of what she saw too: a guest who names an allergy it does not name reopens it.
  if (!ev.dietaryNoted && !ev.allergiesNoted && !Array.isArray(ev.dietaryNotedTags) && !allergyChoicesOf(ev).length) return null;
  const fresh = unnotedGuestNeeds(ev);
  if (!fresh.length) return null;
  const who = {};
  const said = {};   // each reply as the guest typed it (the tag is lowercased)
  const declared = declaredAllergens(ev);
  const calls = (t) => callsAllergy(t, declared);
  const unsure = new Set();   // the people who wrote something the app cannot sort
  for (const g of (Array.isArray(ev.guests) ? ev.guests : [])) {
    if (!g || /^n/i.test(String(g.rsvp || ''))) continue;
    for (const p of personNeeds(g)) for (const t of [...p.tags, ...p.otherAllergies]) if (fresh.includes(t)) { (who[t] = who[t] || []).push(p.name); if (isOther(t) && !calls(t)) unsure.add(p); if (isOther(t) && !said[t] && otherAllergyName(t) === String(p.text || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()) said[t] = String(p.text).trim().replace(/\s+/g, ' '); }
  }
  const names = [...new Set(fresh.flatMap((t) => who[t] || []))];
  // ONE NEED PER GUEST-REPLY, AND THE REPLY IS NEVER THE ONE DROPPED: its words can hold an allergen no tag names. A named need goes
  // where every guest who has it also wrote a reply that says it; the app's own celiac key goes where its guest has a named need.
  const named = fresh.filter((t) => !isOther(t));
  const inAReply = (n) => (who[n] || []).every((w) => fresh.some((t) => isOther(t) && (who[t] || []).includes(w) && dietTagsFor(said[t]).includes(n)));
  const appsOwn = (t) => t === CELIAC_TAG && (who[t] || []).every((w) => named.some((n) => (who[n] || []).includes(w)));
  const needs = fresh.filter((t) => (isOther(t) ? !appsOwn(t) : !inAReply(t)))
    .sort((a, b) => calls(b) - calls(a))
    .filter((t, i, all) => all.findIndex((x) => needLabel(x, declared) === needLabel(t, declared)) === i);
  const one = needs.length === 1 && names.length === 1 && names[0];
  // A noted reply is shown only while a guest still says it: a key an earlier build stored for a fragment ("9)") is not a need.
  const current = guestNeedCounts(ev);
  const noted = (Array.isArray(ev.dietaryNotedTags) ? ev.dietaryNotedTags : []).filter((t) => !fresh.includes(t) && (!isOther(t) || current[t] > 0));
  const label = (t) => needLabel(t, declared);
  // The line says "allergy" only of a need that is one, and "diets" only where every new need is a known diet: a reply the app
  // cannot sort is put to the host as a question, in the owner's sentence (approved 12/26/2026).
  const longReply = one && isOther(needs[0]) && Array.from(otherAllergyName(needs[0])).length > HEADLINE_REPLY_MAX;
  // Each is said on its own: an allergy among the new needs never swallows the question about an unsorted one (re-review, 12/27/2026).
  // A new allergy is reported as one even where allergies were noted, whenever the headline does not show it or a question
  // follows. After the report, the question has its own words (owner, 12/26/2026).
  const allergy = fresh.some(calls);
  const report = !allergy ? '' : ev.allergiesNoted && !unsure.size && !longReply ? 'Allergies were noted. ' : 'A guest reported an allergy. ';
  const ask = !unsure.size ? ''
    : allergy ? (unsure.size === 1 ? 'We’re also not sure what one note meant. Read it and ask if it could be an allergy. '
      : 'We’re also not sure what some notes meant. Read them and ask if any could be an allergy. ')
      : unsure.size === 1 ? 'We’re not sure what a guest meant. Read their note and ask if it could be an allergy. '
        : 'We’re not sure what some guests meant. Read their notes and ask if any could be an allergy. ';
  const lead = report + ask || 'Diets were noted. ';
  return {
    title: one ? names[0] + ' ' + (longReply ? 'sent a food note' : verb(needs[0], declared)) + '.' : (needs.length > 1 ? needs.length : names.length || 1) + ' new needs from replies.',
    // An allergy is named an allergy and listed first (owner 12/13/2026); a diet is only a diet.
    line: lead + 'It’s open again until you note ' + (fresh.length > 1 || !one ? 'these' : 'this one') + '.',
    chips: [...noted.map((t) => ({ label: label(t), isNew: false, allergy: isAllergyTag(t), says: calls(t) })), ...fresh.map((t) => ({ label: label(t), isNew: true, allergy: isAllergyTag(t), says: calls(t) }))]
      .sort((a, b) => b.says - a.says || b.allergy - a.allergy).map(({ says, ...chip }) => chip),
    rows: reopenRows(fresh, fp),
    ...tellOf(fresh, fp, said, declared),
  };
}

/**
 * What the dietary sheet's pinned exit bar does (NYE-25 #82, #118). The step finishes only when the host says "that's
 * everyone", which sat below the fold; while counts exist and are not yet noted, the bar that is always on screen is that
 * note. Otherwise it is a plain Done, and it never claims everyone was noted when nothing was counted.
 */
export function dietDrillExit(event) {
  return anyDietFlagged(event) && !dietaryNoted(event)
    ? { kind: 'note', label: 'That’s everyone — noted' }
    : { kind: 'done', label: 'Done' };
}
