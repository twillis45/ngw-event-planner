// ─── THE PLAYBOOK FOLLOWS THE PLACE (owner report, 12/12/2026) ───────────────
//
// "I ran a playbook, chose INDOOR for location, it was a BBQ-related event and
// the rest of the playbook assumed guests were outside." The host's answer was
// stored (event.indoorOutdoor — the one store the Space sheet's chips and every
// place call write, see knownFacts.indoorOutdoorPatch) and read by the rain
// plan, the forecast and the day-of rain row, but never by the playbook itself:
// the canopy, the bug spray, the forecast watch, the yard games and the grill
// set-up all stayed.
//
// ONE SHARED RULE, NOT PER-PLAYBOOK PATCHES. No playbook flags its outdoor rows
// (there is no `outdoor` field in the data shape), and ~30 playbooks author
// them, so the rule reads the rows' own words with a narrow vocabulary of
// things that exist only because guests are outside — shade, canopies, tents,
// bug spray, sunscreen, the forecast, the rain call, yard games. A row whose
// SUBJECT is one of those goes; a row that only mentions one in a list keeps the
// rest of its list ("fold chairs/canopy" → "fold chairs").
//
// THE GRILL BECOMES "HOW IS THE HOT FOOD GETTING COOKED?" A playbook that
// declares a grill cook lever (cookLever.kind 'grill') is switched to the cook
// lever's indoor kind, whose question and answers already exist and are honest
// (oven or stovetop, grill or smoker outside, slow cooker, air fryer,
// store-bought or delivered — cookLever.js). Its grill rows (fuel, lighting the
// coals, scraping the grill, grill fire safety) stand down until the host
// answers "Grill or smoker outside"; then they come back, because she is
// grilling. No grill set-up is invented for an indoor party.
//
// SILENCE IS NOT INDOORS. Only the answer 'indoor' adjusts anything: outside,
// both, or unanswered returns the authored playbook untouched.
//
// PURE: (playbook, event) in, a playbook out. Memoized per playbook and variant
// so a reader that compares playbooks by identity sees one object per variant.

export const INDOORS_GRILL_ANSWER = 'Grill or smoker outside';

// Things that exist only because guests are outside.
export const OUTDOOR_RE = /\b(?:canop(?:y|ies)|pop-?up tents?|tents?|bug spray|citronella|mosquito(?:es)?|sunscreen|sun ?block|insect repellent|repellent|park shelter|yard games|lawn games|at the gate|the cover|forecast|rain (?:plan|call|fallback|backup)|weather|heat plan|outdoor comfort|shade|sun)\b/i;
// Things that exist only because someone is grilling.
const GRILL_RE = /\b(?:grill(?:s|ed|ing)?|charcoal|propane|coals|chimney(?: starter)?|smoker|the pit|pitmaster|lighter fluid|fire up)\b/i;
// Wording that names the grill where any cooking would do.
const INDOOR_WORDS = [
  [/\bGrill (to|every|all)\b/g, 'Cook $1'],
  [/\bgrill (to|every|all)\b/g, 'cook $1'],
  [/\s+before they leave the grill\b/g, ''],
  [/\bone outdoor outlet\b/g, 'one outlet'],
];

const CONNECT = String.raw`(?:\s*(?:\/|\+|&|\band\b)\s*)`;
const AFTER = new RegExp(`^${CONNECT}`);
const BEFORE = new RegExp(`${CONNECT}$`);

// Remove each matched thing with the connector that ties it to its neighbour.
// A thing with no neighbour is the clause's subject: the clause goes (null).
function removeThings(clause, re) {
  let c = clause;
  for (let guard = 0; guard < 12; guard += 1) {
    const m = c.match(re);
    if (!m) return c;
    const i = m.index;
    const j = i + m[0].length;
    const a = c.slice(j).match(AFTER);
    if (a) { c = c.slice(0, i) + c.slice(j + a[0].length); continue; }
    const b = c.slice(0, i).match(BEFORE);
    if (b) { c = c.slice(0, i - b[0].length) + c.slice(j); continue; }
    return null;
  }
  return c;
}

// One sentence ("Check the forecast; confirm shade/rain plan; loose headcount"
// is three): a head and, after a dash, its explanation. A head that goes takes
// its explanation with it. Inside the head, a comma list keeps what is left.
function scrubSentence(sentence, re) {
  const dash = sentence.match(/\s+[—–]\s+/);
  const head = dash ? sentence.slice(0, dash.index) : sentence;
  const tail = dash ? sentence.slice(dash.index) : '';
  const list = (t) => t.split(/,\s*/).map((it) => removeThings(it, re)).filter((it) => it != null && /[a-z]{3}/i.test(it));
  const kept = list(head);
  if (!kept.length) return null;
  if (!tail || !re.test(tail)) return kept.join(', ') + tail;
  // The explanation is a list too ("The hang — yard games, music, …").
  const rest = list(tail.replace(/^\s+[—–]\s+/, ''));
  return kept.join(', ') + (rest.length ? `${tail.match(/^\s+[—–]\s+/)[0]}${rest.join(', ')}` : '');
}

export function scrubText(text, re) {
  const s = String(text == null ? '' : text);
  if (!re.test(s)) return s;
  const sentences = s.split(/;\s*/);
  const scrubbed = sentences.map((x) => scrubSentence(x, re));
  // A short row whose first sentence went has lost its subject: "Name the grill
  // master out loud; confirm they are in" is not "Confirm they are in".
  if (scrubbed[0] == null && sentences.length <= 2) return '';
  const kept = scrubbed.filter(Boolean);
  if (!kept.length) return '';
  const out = kept.join('; ').trim();
  return /^[A-Z]/.test(s) ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

// A call whose answers are mostly outdoor comfort ("Pop-up canopies + chairs",
// "Reserve a park shelter") is an outdoor call whatever its label says.
const outdoorOptions = (d) => {
  const o = Array.isArray(d && d.options) ? d.options : [];
  return o.length > 0 && o.filter((x) => OUTDOOR_RE.test(String(x))).length * 2 >= o.length;
};

const reword = (s) => INDOOR_WORDS.reduce((t, [re, to]) => t.replace(re, to), String(s));

// ── Who answered indoors ────────────────────────────────────────────────────
export function placeIsIndoors(event) {
  return !!event && event.indoorOutdoor === 'indoor';
}

const answered = (event, id) => {
  const fc = event && event.foodChoices && typeof event.foodChoices === 'object' ? event.foodChoices : {};
  return fc[id] != null && fc[id] !== '' ? fc[id] : null;
};
// A grill lever that only grills for some answers (Get-Together grills only
// when the host chose a cookout) reads that answer, or the call's default.
function grillLeverOn(pb, event) {
  const L = pb && pb.cookLever;
  if (!L || L.kind !== 'grill') return false;
  const g = L.grillWhen;
  if (!g || !g.id) return true;
  const d = (pb.decisions || []).find((x) => x && x.id === g.id);
  const v = answered(event, g.id) != null ? answered(event, g.id) : (d ? d.default : null);
  return Array.isArray(g.in) ? g.in.includes(v) : true;
}

// ── The adjustment ──────────────────────────────────────────────────────────
function adjust(pb, { indoors, grillOn, grillOutside }) {
  const out = { ...pb };
  if (pb.cookLever && pb.cookLever.kind === 'grill' && (indoors || !grillOn)) {
    out.cookLever = { ...pb.cookLever, kind: 'indoor' };
  }
  if (!indoors) return out;
  // The grill's own rows stand down unless she is grilling outside anyway.
  const dropGrill = !!(pb.cookLever && pb.cookLever.kind === 'grill') && !grillOutside;
  const dropRe = dropGrill ? new RegExp(`${OUTDOOR_RE.source}|${GRILL_RE.source}`, 'i') : OUTDOOR_RE;
  const goes = (s, re = dropRe) => re.test(String(s || ''));
  const text = (s) => scrubText(reword(s), dropRe);

  // Rows whose subject is the thing: drop the row.
  const purchases = (pb.purchases || []).filter((p) => !p
    || !(goes(p.item, OUTDOOR_RE) || (dropGrill && p.category !== 'food' && goes(p.item, GRILL_RE))));
  const keptIds = new Set(purchases.filter(Boolean).map((p) => p.id));
  out.purchases = purchases.filter((p) => !p || !p.partOf || keptIds.has(p.partOf));
  if (Array.isArray(pb.rentalsGap)) out.rentalsGap = pb.rentalsGap.filter((r) => !r || !goes(r.item));
  if (Array.isArray(pb.vendors)) out.vendors = pb.vendors.filter((v) => !v || !goes(v.category, OUTDOOR_RE));
  if (Array.isArray(pb.risks)) {
    out.risks = pb.risks.filter((r) => !r || !goes(r.trigger))
      .map((r) => (r && r.mitigation ? { ...r, mitigation: text(r.mitigation) || r.mitigation } : r));
  }
  if (Array.isArray(pb.contingencies)) {
    out.contingencies = pb.contingencies.filter((c) => !c || !goes(String(c.plan || '').split(/;\s*/)[0]));
  }
  if (Array.isArray(pb.dayOfChecklist)) {
    out.dayOfChecklist = pb.dayOfChecklist.filter((i) => !i || (i.id !== 'weather' && !goes(i.label)))
      .map((i) => (i && i.detail ? { ...i, detail: text(i.detail) || '' } : i));
  }
  // A call about outdoor comfort is not asked indoors. A place call (the
  // one that asks where) and the cook lever's own call always stay.
  if (Array.isArray(pb.decisions)) {
    const lever = pb.cookLever && pb.cookLever.decision;
    out.decisions = pb.decisions.filter((d) => !d || d.id === lever || /venue|location|place|setting/i.test(d.id)
      || !(goes(`${d.label || ''} ${d.ask || ''}`, OUTDOOR_RE) || outdoorOptions(d)));
  }
  if (Array.isArray(pb.heartMoments)) out.heartMoments = pb.heartMoments.filter((h) => !goes(h));
  // Rows that list several things: keep the rest of the list.
  if (Array.isArray(pb.tasks)) {
    out.tasks = pb.tasks.map((t) => (t && t.label ? { ...t, label: text(t.label) } : t)).filter((t) => !t || !('label' in t) || t.label);
  }
  if (Array.isArray(pb.milestones)) {
    out.milestones = pb.milestones.map((m) => (m && m.name && goes(m.name) ? { ...m, name: text(m.name) || m.name } : m));
  }
  if (pb.schedules && typeof pb.schedules === 'object') {
    out.schedules = {};
    for (const [k, list] of Object.entries(pb.schedules)) {
      out.schedules[k] = !Array.isArray(list) ? list : list.map((e) => {
        if (!e) return e;
        const key = e.what != null ? 'what' : (e.do != null ? 'do' : null);
        return key ? { ...e, [key]: text(e[key]) } : e;
      }).filter((e) => !e || !(e.what != null || e.do != null) || String(e.what != null ? e.what : e.do).trim());
    }
  }
  return out;
}

const MEMO = new WeakMap();
/** The playbook as it applies to this event's place. Untouched unless answered indoors. */
export function playbookForPlace(pb, event) {
  if (!pb || typeof pb !== 'object') return pb;
  const indoors = placeIsIndoors(event);
  const grillOn = grillLeverOn(pb, event);
  const leverIsGrill = !!(pb.cookLever && pb.cookLever.kind === 'grill');
  if (!indoors && (grillOn || !leverIsGrill)) return pb;
  const grillOutside = indoors && answered(event, 'cook_method') === INDOORS_GRILL_ANSWER;
  const key = `${indoors ? 'in' : 'out'}|${grillOn ? 'g' : '-'}|${grillOutside ? 'o' : '-'}`;
  let byKey = MEMO.get(pb);
  if (!byKey) { byKey = new Map(); MEMO.set(pb, byKey); }
  if (!byKey.has(key)) byKey.set(key, adjust(pb, { indoors, grillOn, grillOutside }));
  return byKey.get(key);
}
