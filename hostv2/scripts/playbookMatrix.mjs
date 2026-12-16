// ─── THE PLAYBOOK MATRIX (owner 12/15/2026: "check all playbooks and see what gaps. be systematic") ───
// Loads the REAL data (the playbook corpus, the taxonomy, the door list, the food readers) through Vite's SSR loader,
// so nothing here is hand-copied, and writes docs/audits/2026-12-15_PLAYBOOK_MATRIX.json + a readable table.
//   node scripts/playbookMatrix.mjs            (from hostv2/)   writes the JSON and prints the tables
//   node scripts/playbookMatrix.mjs --json     prints only the JSON path
// Three matrices: (1) event type x module, (2) FOOD x STAY TYPE for a trip, (3) CATERING x SERVICE STYLE.
// Cell = absent | generic (the shared screen, no playbook content of its own) | specialized (the playbook carries steps/asks for it).
// Re-run after a change: the gap counts at the bottom are what the build must lower.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
const OUT = path.join(REPO, 'docs', 'audits', '2026-12-15_PLAYBOOK_MATRIX.json');
const rel = (p) => path.relative(REPO, p);

// The trip stay types and catering service styles the owner named (12/15/2026). Each entry is a PROBE: how to put the event
// in that state with the app's own words, so the matrix reads what the code does today, not what a doc says it does.
export const STAY_PROBES = [
  { id: 'allInclusive', label: 'All-inclusive resort', probe: { coupleKind: 'An all-inclusive resort' } },
  { id: 'hotel', label: 'Hotel (room only, breakfast, or restaurants nearby)', probe: { pick: 'A room block, no commitment' } },
  { id: 'rental', label: 'Airbnb / vacation rental / house', probe: { pick: 'A host-arranged Airbnb' } },
  { id: 'cabin', label: 'Cabin or campground', probe: { text: 'a cabin' } },
  { id: 'cruise', label: 'Cruise', probe: { coupleKind: 'A cruise' } },
  { id: 'hostel', label: 'Hostel', probe: { text: 'a hostel' } },
  { id: 'family', label: 'Staying with family or friends', probe: { text: 'family' } },
  { id: 'dayTrip', label: 'Day trip (no stay)', probe: { text: 'none' } },
  { id: 'mix', label: 'A mix of stays', probe: { pick: 'Guests book on their own' } },
];
export const STYLE_PROBES = [
  { id: 'dropOff', label: 'Drop-off / delivery', re: /drop-?off|deliver|order(?:ed)?[- ]?in|trays?/i },
  { id: 'pickup', label: 'Pickup', re: /pick-?up|takeout|take-?out/i },
  { id: 'buffet', label: 'Buffet (staffed or not)', re: /buffet/i },
  { id: 'plated', label: 'Plated / seated', re: /plated|sit-?down|seated/i },
  { id: 'family', label: 'Family-style', re: /family[- ]style/i },
  { id: 'stations', label: 'Stations', re: /station/i },
  { id: 'passed', label: 'Passed hors d’oeuvres / cocktail', re: /passed|hors|cocktail (?:hour|reception|party)|appetizer/i },
  { id: 'fullService', label: 'Full service with staff', re: /full[- ]service|in-house|staff/i },
  { id: 'boxed', label: 'Boxed lunches', re: /box(?:ed)? lunch|\bboxed\b/i },
  { id: 'truck', label: 'Food truck', re: /food truck|\btruck\b/i },
  { id: 'bbq', label: 'BBQ / pit master', re: /bbq|barbecue|pit ?master|smoker/i },
  { id: 'potluck', label: 'Potluck (guest-supplied)', re: /potluck|brings?|sign-?up/i },
  { id: 'bar', label: 'Bar / beverage service', re: /bartend|bar service|open bar|cash bar|beverage service/i },
  { id: 'dessert', label: 'Dessert / cake only', re: /dessert|cake|cupcake/i },
];
// What a host needs from a caterer beyond the style (the add-ons the owner listed), tested against the vendor question template.
export const CATERER_ADDONS = [
  ['guarantee', 'Guarantee date', /guarantee/i], ['deposit', 'Deposit and minimum', /deposit|minimum/i],
  ['dietary', 'Dietary matrix', /dietary/i], ['allergen', 'Allergen labeling', /allergen/i],
  ['rentals', 'Rentals', /rental/i], ['setup', 'Setup and teardown', /set-?up|tear-?down|strike/i],
  ['staff', 'Servers and staff', /staff|server/i], ['equipment', 'Chafing and equipment', /chafing|equipment/i],
  ['serviceware', 'Serviceware', /serviceware|plates|utensils/i], ['tasting', 'Tasting', /tasting/i],
  ['window', 'Delivery window', /delivery window|arrival/i], ['leftovers', 'Leftovers', /leftover/i],
];

const MODULES = [
  { k: 'guests', col: 'Guests', door: ['guests'], re: /guest|rsvp|headcount|invite/i },
  { k: 'food', col: 'Food / Catering', door: ['food'], re: /food|menu|cater|meal|dinner|brunch|cook|grocer|drink|\bbar\b|cake|snack|bbq|grill/i },
  { k: 'lodging', col: 'Lodging / Stay', door: ['lodging'], re: /lodg|\bstay\b|hotel|room|airbnb|sleep|cabin/i },
  { k: 'air', col: 'Flights / Travel', door: ['air'], re: /flight|\bfly|airport|airline|passport|travel_booking/i },
  { k: 'ground', col: 'Rides / Rental', door: ['ground'], re: /\bride|rental car|shuttle|transport|parking|\bdrive\b|ground/i },
  { k: 'money', col: 'Money', door: ['budget', 'costshare', 'split'], re: /budget|money|deposit|split|\bpay|cost/i },
  { k: 'seating', col: 'Seating', door: ['seating'], re: /seat|table plan|place card/i },
  { k: 'dayof', col: 'Day-of', door: ['days', 'rain'], re: /day-?of|run of show|schedule|timeline|rehearsal/i },
  { k: 'invite', col: 'Invite', door: ['guests'], re: /invit|save the date|rsvp/i, viaDoor: true },
  { k: 'vendors', col: 'Vendors', door: ['vendors'], re: /vendor|book|hire/i },
  { k: 'insurance', col: 'Insurance', door: [], re: /insur/i },
  { k: 'gifts', col: 'Gifts', door: [], re: /gift|registry|favor/i },
  { k: 'calendar', col: 'Calendar', door: ['calendar'], re: /^$/ },
];

const text = (o) => `${o.id || ''} ${o.title || ''} ${o.task || ''} ${o.label || ''} ${o.ask || ''} ${o.category || ''}`;

function dataFileLines() {
  const dir = path.join(REPO, 'src', 'lib', 'playbooks', 'data');
  const map = {};
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
    const i = src.findIndex((l) => /^\s*type:\s*['"]/.test(l));
    const m = i >= 0 && src[i].match(/type:\s*['"]([^'"]+)['"]/);
    if (m) map[m[1]] = { file: rel(path.join(dir, f)), line: i + 1, decisionsLine: (src.findIndex((l) => /^\s*decisions:\s*\[/.test(l)) + 1) || null };
  }
  return map;
}

export async function loadApp() {
  const server = await createServer({
    configFile: false, root: path.join(REPO, 'hostv2'), logLevel: 'error',
    resolve: { alias: { '@app': path.join(REPO, 'src') } },
    server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom',
  });
  const L = (p) => server.ssrLoadModule('/@fs' + path.join(REPO, p));
  const app = {
    server,
    pbs: await L('src/lib/playbooks/index.js'),
    tax: await L('src/lib/eventTaxonomy.mjs'),
    dir: await L('src/lib/sectionDirectory.js'),
    meals: await L('src/lib/tripMeals.js'),
    lodg: await L('src/lib/lodgingIntel.js'),
    vq: await L('src/lib/vendorQuestions.js'),
    stay: await L('src/lib/stayTypes.js'),
    svc: await L('src/lib/playbooks/serviceStyles.js'),
  };
  return app;
}

function doorKeys(app, type, travel) {
  const event = { type, isDestination: !!travel, date: '2027-03-01', endDate: travel ? '2027-03-04' : undefined, lodging: travel ? { hotelName: 'X' } : undefined, costSharing: !!travel };
  const t = { relevant: !!travel, air: { roster: [], conflicts: [] }, ground: { needRide: [], unmatched: [] } };
  return new Set(app.dir.sectionGroups({ event, travel: t, outdoor: false }).flatMap((g) => g.rows.map((r) => r.k)));
}

function typeRows(app) {
  const lines = dataFileLines();
  const rows = [];
  for (const [type, tx] of Object.entries(app.tax.EVENT_TAXONOMY)) {
    const pb = app.pbs.ALL_PLAYBOOKS.find((p) => p.type === type) || null;
    const doors = doorKeys(app, type, !!tx.travel);
    const loc = lines[type] || null;
    const items = pb ? [...(pb.tasks || []), ...(pb.decisions || []), ...(pb.purchases || []), ...(pb.vendors || [])] : [];
    const cells = {};
    for (const m of MODULES) {
      const hasDoor = m.door.some((d) => doors.has(d));
      const hits = pb && m.re.source !== '^$' ? items.filter((o) => m.re.test(text(o))) : [];
      const steps = pb ? (pb.tasks || []).filter((o) => m.re.source !== '^$' && m.re.test(text(o))).length : 0;
      const asks = pb ? (pb.decisions || []).filter((o) => m.re.source !== '^$' && m.re.test(text(o))).length : 0;
      let state = 'absent';
      if (m.k === 'dayof') state = pb && (Object.values(pb.schedules || {}).some((a) => a && a.length) || (pb.dayOfChecklist || []).length) ? 'specialized' : hasDoor ? 'generic' : 'absent';
      else if (m.k === 'vendors') state = pb && (pb.vendors || []).length ? 'specialized' : hasDoor ? 'generic' : 'absent';
      else if (m.k === 'insurance') state = hits.length ? 'specialized' : 'absent';
      else if (m.k === 'gifts') state = hits.length ? 'specialized' : 'absent';
      else if (m.k === 'calendar') state = hasDoor ? 'generic' : 'absent';
      else state = hits.length ? 'specialized' : hasDoor ? 'generic' : 'absent';
      if (m.viaDoor && !doors.has('guests')) state = 'absent';
      cells[m.k] = { state, door: hasDoor, steps, asks, src: loc && state === 'specialized' ? `${loc.file}:${m.k === 'dayof' || m.k === 'vendors' ? loc.line : (loc.decisionsLine || loc.line)}` : (state === 'generic' ? 'src/lib/sectionDirectory.js (shared door)' : null) };
    }
    rows.push({
      type, family: tx.family, travel: !!tx.travel, hasPlaybook: !!pb, source: loc ? `${loc.file}:${loc.line}` : null,
      steps: pb ? (pb.tasks || []).length : 0, asks: pb ? (pb.decisions || []).length : 0, purchases: pb ? (pb.purchases || []).length : 0, vendors: pb ? (pb.vendors || []).length : 0,
      doorCount: doors.size, cells,
    });
  }
  return rows;
}

// (A) FOOD x STAY TYPE. Each stay is put into the state the app records it in TODAY, and the food readers are called for real.
function foodByStay(app) {
  const { meals, lodg, pbs } = app;
  const ev = (type, extra) => ({ id: 'e1', type, isDestination: true, date: '2027-03-01', endDate: '2027-03-04', guestCount: 8, foodChoices: {}, ...extra });
  const baseDecisions = (event) => pbs.playbookDecisionBoard ? null : null;
  const out = [];
  const baseline = (() => {
    const e = ev('Group Trip', { foodChoices: { dest_lodging: 'Guests book on their own' } });
    return { kitchen: lodg.kitchenSignal(e).value, plans: meals.MEAL_PLANS.map((p) => p.id) };
  })();
  for (const s of STAY_PROBES) {
    const group = ev('Group Trip');
    const couple = ev('Couples Trip', { guestCount: 2 });
    const rec = { id: s.id, label: s.label };
    // Can the host RECORD this stay at all? The recorded answers are the dest_lodging options (four) and Couples Trip's trip_kind.
    const recordable = [];
    const picks = app.lodg.DEST_LODGING_OPTIONS || pbs.DEST_LODGING_OPTIONS;
    if (s.probe.pick && picks.includes(s.probe.pick)) recordable.push('dest_lodging');
    const tripKind = (pbs.getPlaybook('Couples Trip').decisions.find((d) => d.id === 'trip_kind') || {}).options || [];
    if (s.probe.coupleKind && tripKind.includes(s.probe.coupleKind)) recordable.push('Couples Trip trip_kind');
    if (app.stay.stayType(s.id)) recordable.push('stayType (src/lib/stayTypes.js)');
    rec.recordedBy = recordable;
    rec.recordable = recordable.length > 0;
    // Does anything the food plan reads change when it is recorded? (kitchen is the only stay fact the food readers take)
    const fc = s.probe.pick ? { dest_lodging: s.probe.pick } : {};
    const g = ev('Group Trip', { foodChoices: fc });
    rec.kitchen = lodg.kitchenSignal(g).value;
    rec.kitchenChangesFood = rec.recordable && rec.kitchen !== baseline.kitchen;
    // The trip_kind answer for a couple (cruise, all-inclusive) is a call on the board; no food reader takes it.
    const tripKindFeedsFood = false;
    const stayAsks = pbs.injectedDecisionsFor(ev('Group Trip', { stayType: s.id }), pbs.getPlaybook('Group Trip')).filter((d) => d.id.startsWith('stay_')).length;
    rec.feedsFood = rec.kitchenChangesFood || stayAsks > 0 || (recordable.includes('Couples Trip trip_kind') && tripKindFeedsFood);
    rec.foodAsks = stayAsks;
    // Meal plans offered for it: the same three for every stay.
    rec.mealPlansOffered = meals.MEAL_PLANS.map((p) => p.id);
    rec.mealPlansAdaptToStay = app.stay.mealPlansOffered(ev('Group Trip', { stayType: s.id }), meals.MEAL_PLANS.map((p) => p.id)).length !== meals.MEAL_PLANS.length;
    // Food asks injected for it: read the decision board the host sees for that event.
    try {
      const board = pbs.injectedDecisionsFor(g, pbs.getPlaybook('Group Trip')).map((d) => d.id);
      rec.injectedAsks = board;
    } catch (_e) { rec.injectedAsks = []; }
    out.push(rec);
  }
  for (const r of out) {
    r.gap = !r.recordable ? 'large' : (r.foodAsks > 0 ? 'none' : r.feedsFood ? 'small' : 'large');
    r.evidence = !r.recordable ? 'no answer in the app names this stay; the host cannot say it'
      : r.recordedBy.join(' + ') + (r.feedsFood ? ' sets the kitchen only' : ' is recorded but no food reader takes it');
  }
  return { baseline, rows: out };
}

// (B) CATERING x SERVICE STYLE. Per playbook: the whole-meal call, its options, which service styles those options name.
function cateringByStyle(app) {
  const { pbs, vq } = app;
  const rows = [];
  for (const pb of pbs.ALL_PLAYBOOKS) {
    const approach = pbs.foodApproach({ type: pb.type, foodChoices: {} });
    const dec = (pb.decisions || []).find((d) => d.id === approach.decisionId) || null;
    const styleDecs = (pb.decisions || []).filter((d) => /service_style|catering_style|format/.test(d.id));
    const options = [...new Set([...(dec ? dec.options || [] : []), ...styleDecs.flatMap((d) => d.options || [])])];
    const catererOptions = options.filter((o) => pbs.CATERER_OPTION_RE.test(String(o)));
    const styles = STYLE_PROBES.filter((s) => options.some((o) => s.re.test(String(o)))).map((s) => s.id);
    const catVendor = (pb.vendors || []).some((v) => /cater|food/i.test(v.category || ''));
    rows.push({ type: pb.type, foodDecision: dec ? dec.id : null, optionCount: options.length, catererOptions: catererOptions.length, hasCateringVendor: catVendor, styles, hasCatering: catererOptions.length > 0 || catVendor });
  }
  // What the caterer record captures today (the vendor question template), per add-on.
  const tmpl = vq.getVendorRequiredQuestions({ category: 'Catering', name: 'x' }, { id: 'e', guests: [] }) || [];
  const keys = (Array.isArray(tmpl) ? tmpl : tmpl.questions || []).map((q) => `${q.key} ${q.question}`);
  const askLabels = Object.values(app.svc.STYLE_FIELDS).map((f) => f.ask + ' ' + f.label);
  const addons = CATERER_ADDONS.map(([id, label, re]) => ({ id, label, captured: keys.some((k) => re.test(k)) || askLabels.some((k) => re.test(k)) }));
  return { rows, addons, templateKeys: keys };
}

function consistency(matrix) {
  const out = [];
  for (const r of matrix) {
    if (!r.hasPlaybook) out.push({ type: r.type, kind: 'type in the taxonomy with no playbook', detail: 'steps, asks and vendors come only from the shared floor' });
    if (r.hasPlaybook && r.cells.food.state === 'specialized' && !r.cells.food.steps && !r.cells.food.asks) out.push({ type: r.type, kind: 'food content with no food step or ask' });
    if (r.travel && r.hasPlaybook && r.cells.lodging.state !== 'specialized') out.push({ type: r.type, kind: 'travel type with no stay step or ask of its own', detail: 'the lodging door is the shared cockpit' });
    if (r.travel && r.cells.food.state === 'generic') out.push({ type: r.type, kind: 'travel type with food but no stay-aware food ask' });
  }
  return out;
}

function fmtTable(matrix) {
  const cols = MODULES.map((m) => m.col);
  const mark = { absent: '.', generic: 'g', specialized: 'S' };
  const head = `| Type | Fam | Steps | Asks | ${cols.join(' | ')} |\n|---|---|---|---|${cols.map(() => '---').join('|')}|`;
  const body = matrix.map((r) => `| ${r.type}${r.hasPlaybook ? '' : ' (no playbook)'} | ${r.family} | ${r.steps} | ${r.asks} | ${MODULES.map((m) => mark[r.cells[m.k].state]).join(' | ')} |`);
  return [head, ...body].join('\n');
}

export async function buildMatrix() {
  const app = await loadApp();
  try {
    const types = typeRows(app);
    const foodStay = foodByStay(app);
    const catering = cateringByStyle(app);
    const issues = consistency(types);
    const tally = (k) => types.reduce((m, r) => ({ ...m, [r.cells[k].state]: (m[r.cells[k].state] || 0) + 1 }), {});
    const counts = {
      eventTypes: types.length, playbooks: types.filter((r) => r.hasPlaybook).length, typesWithoutPlaybook: types.filter((r) => !r.hasPlaybook).length,
      byModule: Object.fromEntries(MODULES.map((m) => [m.k, tally(m.k)])),
      stayTypesNotRecordable: foodStay.rows.filter((r) => !r.recordable).length,
      stayTypesNotFeedingFood: foodStay.rows.filter((r) => !r.feedsFood).length,
      stayFoodGapsLarge: foodStay.rows.filter((r) => r.gap === 'large').length,
      serviceStylesNamedByNoPlaybook: STYLE_PROBES.filter((s) => !catering.rows.some((r) => r.styles.includes(s.id))).length,
      serviceStylesInTheTable: app.svc.SERVICE_STYLES.length, addonsAsksInTheTable: Object.keys(app.svc.STYLE_FIELDS).length,
      cateringAddonsNotCaptured: catering.addons.filter((a) => !a.captured).length,
      consistencyIssues: issues.length,
    };
    return { generated: new Date().toISOString().slice(0, 10), counts, types, foodStay, catering, issues, table: fmtTable(types) };
  } finally { await app.server.close(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const m = await buildMatrix();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(m, null, 1) + '\n');
  if (process.argv.includes('--json')) console.log(rel(OUT));
  else {
    console.log(m.table + '\n\nKey: S specialized (the playbook carries steps/asks), g generic (shared screen only), . absent\n');
    console.log('FOOD x STAY'); for (const r of m.foodStay.rows) console.log(`  ${r.gap.padEnd(5)} ${r.label.padEnd(54)} recordable=${r.recordable} feedsFood=${r.feedsFood}  ${r.evidence}`);
    console.log('\nCATERING add-ons not captured: ' + m.catering.addons.filter((a) => !a.captured).map((a) => a.label).join(', '));
    console.log('Service styles no playbook names: ' + STYLE_PROBES.filter((s) => !m.catering.rows.some((r) => r.styles.includes(s.id))).map((s) => s.label).join(', '));
    console.log('\nCOUNTS ' + JSON.stringify(m.counts));
  }
}
