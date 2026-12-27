// ─── HOW IS THE FOOD SERVED? ONE TABLE (owner 12/15/2026: "catered only lists the drop off") ───────────────────────
// A caterer is not one service. Drop-off, a staffed buffet, a plated dinner, stations, a truck and a pit master ask a host for
// different things (a delivery window, servers, chafing, a place to park), and every caterer asks for a few of the same (the
// final headcount, a deposit, the food needs, a tasting). This table is the one list of styles and of the questions each needs.
//
// ONE READER. `serviceStyleOf(event, pb)` is the style: the host's pick on the one question below, or, where the playbook already
// asks its own (Wedding's catering_style, Friendsgiving's service_style, Dinner Party's format), that pick read through each
// style's `match`, so nobody is asked twice. `serviceStyleDecisionsFor` is the one builder, registered in the playbook engine's
// DECISION_INJECTORS; it raises the style question, then only the follow-ups that style needs (STYLE_FIELDS, in order), then the
// ones every caterer needs (COMMON_FIELDS). `seating` is what serviceStyle.js (buffet or seated) reads, so it is no second list.
// No prices, names or vendors live here.
// The most follow-up asks open at once after a style is picked.
export const MAX_OPEN = 3;
export const SERVE_STYLE_ID = 'serve_style';
export const SERVE_FIELD_PREFIX = 'serve_';
// The playbook decisions that already ask the style; when one exists, the question here is not raised.
export const OWN_STYLE_DECISIONS = ['catering_style', 'service_style', 'format'];

export const SERVICE_STYLES = [
  { id: 'dropOff', label: 'Drop-off or delivery', match: /drop-?off|deliver|order(?:ed)?[- ]?in|trays?/i, seating: 'buffet', fields: ['window', 'setup', 'serviceware'] },
  { id: 'pickup', label: 'Pickup', match: /pick-?up|take-?out/i, seating: 'buffet', fields: ['pickupTime', 'serviceware'] },
  { id: 'buffet', label: 'Buffet', match: /buffet|grazing/i, seating: 'buffet', fields: ['staffing', 'chafing', 'staff'] },
  { id: 'plated', label: 'Plated and seated', match: /plated|sit-?down|seated/i, seating: 'seated', fields: ['courses', 'staff', 'timeline'] },
  { id: 'familyStyle', label: 'Family-style', match: /family[- ]style/i, seating: 'seated', fields: ['serviceware', 'staff'] },
  { id: 'stations', label: 'Stations', match: /stations?\b/i, seating: 'buffet', fields: ['staff', 'power'] },
  { id: 'passed', label: 'Passed hors d’oeuvres', match: /passed|hors d|cocktail (?:hour|reception)/i, seating: null, fields: ['staff', 'timeline'] },
  { id: 'fullService', label: 'Full service with staff', match: /full[- ]service|in-house/i, seating: 'seated', fields: ['staff', 'rentals', 'setup'] },
  { id: 'boxed', label: 'Boxed lunches', match: /box(?:ed)? lunch|\bboxed\b/i, seating: 'buffet', fields: ['window', 'labels'] },
  { id: 'truck', label: 'Food truck', match: /food truck|\btruck\b/i, seating: 'buffet', fields: ['parking', 'power', 'window'] },
  { id: 'bbq', label: 'BBQ or pit master', match: /bbq|barbecue|pit ?master|smoker/i, seating: 'buffet', fields: ['smoker', 'setup'] },
  { id: 'potluck', label: 'Potluck, guests bring it', match: /potluck|sign-?up/i, seating: 'buffet', fields: ['signup'], noCaterer: true },
  { id: 'bar', label: 'Bar and drinks service', match: /bartend|bar service|open bar/i, seating: null, fields: ['bartenders'] },
  { id: 'dessert', label: 'Dessert or cake only', match: /dessert|cake only/i, seating: null, fields: ['window'] },
];
// What every caterer asks of a host, whatever the style. Not asked for a potluck.
export const COMMON_FIELDS = ['guarantee', 'deposit', 'dietaryMatrix', 'tasting', 'leftovers'];

// The tasting answers that say there will be none ('Booked' is not a tasting done).
const NO_TASTING = ['Not offered', 'Skipping it'];
const FOOD_LIST_SENT = 'Yes, the list is sent';
export const STYLE_FIELDS = {
  window: { ask: 'Is the delivery window agreed?', label: 'Delivery window', options: ['Yes, a window is agreed', 'Not yet'] },
  pickupTime: { ask: 'Is the pickup time set?', label: 'Pickup time', options: ['Yes, it is set', 'Not yet'] },
  setup: { ask: 'Who sets up and clears?', label: 'Setup and cleanup', options: ['The caterer', 'We do', 'Hired helpers'] },
  serviceware: { ask: 'Who brings plates and utensils?', label: 'Plates and utensils', options: ['The caterer', 'We do', 'Rented'] },
  staffing: { ask: 'Is the buffet staffed?', label: 'Buffet staff', options: ['Yes, the caterer staffs it', 'No, it is self-serve'] },
  chafing: { ask: 'Who brings the chafing dishes and warmers?', label: 'Chafing and warmers', options: ['The caterer', 'We do', 'Rented'] },
  staff: { ask: 'Are the servers in the contract?', label: 'Servers', options: ['Yes, it says how many', 'Not yet asked'] },
  courses: { ask: 'How many courses?', label: 'Courses', options: ['Two', 'Three', 'Four or more'] },
  timeline: { ask: 'Is the service timeline written down?', label: 'Service timeline', options: ['Yes', 'Not yet'] },
  power: { ask: 'Does the caterer need power or water?', label: 'Power and water', options: ['Yes, it is arranged', 'Yes, not arranged yet', 'No'] },
  rentals: { ask: 'Who orders the tables, linens and chairs?', label: 'Rentals', options: ['The caterer', 'The venue', 'We do'] },
  labels: { ask: 'Will each box be labeled for food needs?', label: 'Box labels', options: ['Yes', 'Not yet asked'] },
  parking: { ask: 'Is there room for the truck to park?', label: 'Truck parking', options: ['Yes, a spot is picked', 'Not checked yet'] },
  smoker: { ask: 'Where does the pit or smoker go?', label: 'Pit or smoker', options: ['A spot is chosen', 'Not yet'] },
  signup: { ask: 'Is there a sign-up for who brings what?', label: 'Who brings what', options: ['Yes, it is going out', 'Not yet'] },
  bartenders: { ask: 'Who pours?', label: 'Who pours', options: ['A bartender', 'Guests pour', 'Not decided'] },
  guarantee: { ask: 'Is the final headcount date on the contract?', label: 'Final headcount date', options: ['Yes, I have the date', 'Not yet asked'] },
  deposit: { ask: 'Is a deposit or a minimum due?', label: 'Deposit or minimum', options: ['Deposit paid', 'Deposit due', 'No deposit or minimum'] },
  dietaryMatrix: { ask: 'Does the caterer have everyone’s food needs?', label: 'Food needs sent', options: [FOOD_LIST_SENT, 'Not yet', 'No one has food needs'] },
  tasting: { ask: 'Is there a tasting?', label: 'Tasting', options: ['Booked', ...NO_TASTING] },
  leftovers: { ask: 'What happens to leftovers?', label: 'Leftovers', options: ['The caterer packs them', 'We keep them', 'We pass them on'] },
};

const BY_ID = Object.fromEntries(SERVICE_STYLES.map((s) => [s.id, s]));
export const serviceStyleRow = (id) => BY_ID[String(id || '')] || null;

const picks = (event) => ((event && event.foodChoices && typeof event.foodChoices === 'object') ? event.foodChoices : {});

/** True when the host answered that there is no tasting: the one reader of that answer. */
export const tastingRuledOut = (event) => NO_TASTING.includes(picks(event)[SERVE_FIELD_PREFIX + 'tasting']);

/** True when the host answered that the caterer has the food needs list. Their word, not proof. */
export const foodListSaidSent = (event) => picks(event)[SERVE_FIELD_PREFIX + 'dietaryMatrix'] === FOOD_LIST_SENT;

/** The style the host picked (the table row), or null. Reads the one question here, else the playbook's own style question. */
export function serviceStyleOf(event, pb) {
  const p = picks(event);
  const own = SERVICE_STYLES.find((s) => s.label === p[SERVE_STYLE_ID]);
  if (own) return own;
  for (const id of OWN_STYLE_DECISIONS) {
    if (!(pb && (pb.decisions || []).some((d) => d && d.id === id))) continue;
    const v = String(p[id] || '');
    const hit = v && SERVICE_STYLES.find((s) => s.match.test(v));
    if (hit) return hit;
  }
  return null;
}

const decisionFor = (id, f, why) => ({
  id, ask: f.ask, label: f.label, options: f.options, default: null,
  when: 'T-30d', blocks: ['food'], weight: 'med', reversibility: 'reversible', emotionalWeight: 'low', difmCapable: 'needs-host',
  priorityBasis: { rationale: 'The caterer needs this answer before the date, and the food plan waits on it.', tier: 'reasoned' },
  why: why || f.why || 'The caterer needs this answer before the date.',
});

/**
 * The calls the food service raises: the style question (unless the playbook already asks its own), then the follow-ups that
 * style needs, then the ones every caterer needs. `carried` is the playbook's food approach: `{ usesCaterer, communityBrings }`.
 * Nothing is raised for a meal the host cooks.
 */
export function serviceStyleDecisionsFor(event, pb, carried) {
  const c = carried || {};
  if (!(c.usesCaterer || c.communityBrings)) return [];
  const out = [];
  const hasOwn = !!(pb && (pb.decisions || []).some((d) => d && OWN_STYLE_DECISIONS.includes(d.id) && (d.options || []).some((o) => SERVICE_STYLES.some((s) => s.match.test(String(o))))));
  if (!hasOwn) {
    out.push(decisionFor(SERVE_STYLE_ID, { ask: 'How is the food served?', label: 'How the food is served', options: SERVICE_STYLES.map((s) => s.label) }, 'The style decides what else to ask the caterer: a delivery window, servers, warmers, a place to park.'));
  }
  const style = serviceStyleOf(event, pb);
  if (!style) return out;
  const ids = [...style.fields, ...(style.noCaterer ? [] : COMMON_FIELDS)];
  // PROGRESSIVE (owner doctrine, about three to-dos): never more than MAX_OPEN follow-ups unanswered at once. Answered ones stay
  // listed; the next unanswered ones appear as room opens, the style's own first, then the common ones.
  const p = picks(event);
  let open = 0;
  for (const f of [...new Set(ids)]) {
    if (!STYLE_FIELDS[f]) continue;
    const answered = p[SERVE_FIELD_PREFIX + f] != null;
    if (!answered && open >= MAX_OPEN) break;
    out.push(decisionFor(SERVE_FIELD_PREFIX + f, STYLE_FIELDS[f]));
    if (!answered) open += 1;
  }
  return out;
}
