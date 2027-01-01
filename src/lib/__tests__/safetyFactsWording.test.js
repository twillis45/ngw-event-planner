// What a playbook tells a host about safety says what the pages it cites say
// (second check of 12/31/2026, findings C1-C9). Each test reads EVERY playbook,
// so a twin line added later is caught too.
import { ALL_PLAYBOOKS, choicePickFor, playbookDayOfChecklist, playbookRisks } from '../playbooks';
import { resolveGroundingSource } from '../knowledge/groundingSources';

// Research records and the reasons behind a call are not instructions to the host.
const NOT_HOST_TEXT = new Set(['provenance', 'costProvenance', 'quantityProvenance', 'knowledge', 'culturalContext', 'priorityBasis', 'sources', 'sourcingPrices']);
const strings = (x, out = []) => {
  if (typeof x === 'string') out.push(x);
  else if (Array.isArray(x)) x.forEach((v) => strings(v, out));
  else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => { if (!NOT_HOST_TEXT.has(k)) strings(v, out); });
  return out;
};
const rows = (x, out = []) => {
  if (Array.isArray(x)) x.forEach((v) => rows(v, out));
  else if (x && typeof x === 'object') {
    if (x.when && (x.what || x.label)) out.push(x);
    Object.entries(x).forEach(([k, v]) => { if (!NOT_HOST_TEXT.has(k)) rows(v, out); });
  }
  return out;
};
const ALL = ALL_PLAYBOOKS.flatMap((pb) => strings(pb).map((s) => ({ id: pb.type, s })));
const sentences = ALL.flatMap(({ id, s }) => s.split(/(?<=[.;])\s+/).map((t) => ({ id, s: t })));
const hits = (list, test) => list.filter(({ s }) => test(s)).map(({ id, s }) => `${id}: ${s.slice(0, 110)}`);
const pb = (type) => ALL_PLAYBOOKS.find((p) => p.type === type);
const byId = (type, id) => strings([].concat(...Object.values(pb(type)).filter(Array.isArray)).find((r) => r && r.id === id)).join(' ');

test('C1: charcoal is never burned indoors or by a doorway (CDC, CPSC 465)', () => {
  expect(hits(ALL, (s) => /roast indoors with|by an open door|roast[^.]*by the door|(?<!never )silence[^.]*detector/i.test(s))).toEqual([]);
  expect(byId('Ethiopian Coffee Ceremony', 'r_openflame')).toMatch(/never burn charcoal indoors, in a garage or near a doorway.*carbon monoxide/i);
});

test('C2 and C9: no burner, fryer, steam pot or grill goes under a roof, canopy or garage', () => {
  const thing = /\b(burner|fryer|steam pot|grill(?! master))\b/i;
  const roof = /carport|(?<!chairs\/)canopy|garage|under cover|deck cover|overhang|sheltered|covered spot/i;
  const refused = /\bnever\b|\bno canopy\b|\bstays? (outside|out in the open)\b|\baway from\b/i;
  expect(hits(sentences, (s) => thing.test(s) && roof.test(s) && !refused.test(s))).toEqual([]);
  expect(hits(ALL, (s) => /open garage/i.test(s))).toEqual([]);
});

test('C3: coffee is never part of getting anyone home (NIAAA, MADD)', () => {
  const claim = /sober|before driving|getting[- ]home|safe[- ]rides|before the road|with coffee out|road with coffee|coffee poured|over-?served|for the drivers/i;
  expect(hits(sentences, (s) => /coffee/i.test(s) && claim.test(s) && !/does not sober|won't sober anyone up/i.test(s))).toEqual([]);
});

test('C4: no plate is called safe for a restriction nobody asked about', () => {
  expect(hits(ALL, (s) => /universal safe|fruit\/nuts|covers most diets/i.test(s))).toEqual([]);
  for (const p of ALL_PLAYBOOKS) {
    for (const c of p.contingencies || []) {
      if (/didn't know|unknown/i.test(`${c.trigger || ''} ${c.plan}`)) expect(`${p.type}: ${c.plan}`).toMatch(/can't eat.*sealed food with a label they can read/i);
    }
  }
});

test('C5: crawfish boil at least 5 minutes from the return to a boil (LSU AgCenter, SRAC)', () => {
  expect(hits(ALL.filter(({ id }) => id === 'Crawfish Boil'), (s) => /3-5 min|20-30 min(utes)? for flavor|soak ~?20-30/i.test(s))).toEqual([]);
  for (const id of ['t_boil', 'r_overcook']) expect(byId('Crawfish Boil', id)).toMatch(/back (at|to) a boil.*5.*soak 10 to 15/i);
});

// C6: food is put away within two hours of going out (USDA FSIS, FDA).
const mins = (when) => {
  const m = /^T0(?:\s*([+-])\s*(?:(\d+):(\d+)|(\d+(?:\.\d+)?)h|(\d+)m))?$/.exec(String(when || ''));
  if (!m) return null;
  const v = m[2] != null ? Number(m[2]) * 60 + Number(m[3]) : m[4] != null ? Number(m[4]) * 60 : Number(m[5] || 0);
  return m[1] === '-' ? -v : v;
};
const SERVES = /food out|first plates|first batch out|first boil|^the dump|^dinner|the meal|blessing, then serve|^seated: first|^serve:|^plates: elders|grill starts serving|crabs hit the table|buffet (opens|moves)|grazing table opens|^break: (hot )?food|snacks go out|first round off|set out food|food already out|food and the guessing|^have dinner together|^food,|spread open/i;
const PACKS = /leftover|to-go (plate|pan|box)|take (a )?plates? (of|home)|fix a plate to take|pressing plates|send every(body|one) home with a plate|food away|ice down/i;
// The morning after, or a step that only buys or stages containers, packs nothing.
const NOT_PACKING = /containers (stacked|you already bought)|shop for|leftover (midnight|candy)|party leftover|ready the to-go|leftover cake|midnight food away/i;

test('C6: every row that packs food is within two hours of the food going out', () => {
  const late = [];
  for (const p of ALL_PLAYBOOKS) {
    const all = rows(p);
    const served = Math.min(...all.filter((r) => r.what && SERVES.test(r.what)).map((r) => mins(r.when)).filter((v) => v != null && v >= -30));
    const packing = all.filter((r) => { const t = r.what || r.label; const at = mins(r.when); return PACKS.test(t) && !NOT_PACKING.test(t) && at != null && at > 0; });
    if (!packing.length) continue;
    if (!Number.isFinite(served)) { late.push(`${p.type}: packs food but no row says when it goes out`); continue; }
    for (const r of packing) if (mins(r.when) - served > 120) late.push(`${p.type}: out ${served}m, ${r.when} ${(r.what || r.label).slice(0, 50)}`);
  }
  expect(late).toEqual([]);
});

test('C7: a time limit for food that sits out names the 90°F half too', () => {
  const rule = (s) => /perishable|sits? out|left out|out of the refrigerator|leave them out|room temperature|food out too/i.test(s) && /\b(2|two) hours\b|\b\d-\d ?h\b|~?\dh in the heat/i.test(s);
  expect(hits(ALL, (s) => rule(s) && !/90°F/.test(s))).toEqual([]);
  // The engine's own day-of rows are twins of the playbooks' rows.
  const engine = ['Birthday', 'Dinner Party', 'Wedding'].flatMap((type) => playbookDayOfChecklist({ id: 'x', type, date: '2027-06-12', guestCount: 20 }).items.map((i) => ({ id: type, s: i.detail })));
  expect(hits(engine, (s) => rule(s) && !/90°F/.test(s))).toEqual([]);
  expect(hits(ALL, (s) => /1-2h in the heat|85°\+ heat nothing perishable/i.test(s))).toEqual([]);
});

test('C8: the bar closes at least an hour before the end (Washington LCB, Pennsylvania)', () => {
  expect(hits(ALL, (s) => /last call ~?30|30 (to|-) ?45|~30-45|30 minutes before (the )?(posted )?end/i.test(s))).toEqual([]);
  expect(hits(sentences, (s) => /(close[sd]? the bar|bar closing|stop (serving|pouring)( alcohol)?)\b[^.;]*\b(before)/i.test(s) && !/hour/i.test(s))).toEqual([]);
});

test('the rows rewritten for C1-C9 cite pages that are registered', () => {
  const cited = [];
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.id && Array.isArray(x.sources)) cited.push(...x.sources); Object.values(x).forEach(walk); } };
  ALL_PLAYBOOKS.forEach((p) => walk([p.tasks, p.risks, p.contingencies, p.dayOfChecklist]));
  for (const id of ['cdc-co', 'cpsc-charcoal-co', 'kingkooker-boil-burner', 'cpsc-turkey-fryer-2003', 'niaaa-holiday-spirits', 'fsis-big9', 'lsu-ag-crawfish', 'srac-crawfish', 'fsis-danger-zone', 'wa-lcb-party-tips', 'usfa-outdoor-fires']) {
    expect(cited).toContain(id);
    const s = resolveGroundingSource(id);
    expect(`${id} ${s && s.url}`).toMatch(/ https:/);
  }
});

// ── U1-U13: the lines no page backed, or that said nothing ──────────────────
const ev = (type, foodChoices) => ({ id: 'e', type, date: '2027-06-12', venue: 'Our backyard', venueKind: 'home', venueState: 'TX', guestCount: 20, foodChoices });
const risk = (type, id, picks) => (playbookRisks(ev(type, picks)).items.find((r) => r.id === id) || {}).mitigation || '';

test('U1: every food-allergy risk says to use the epinephrine and call 911 (FARE)', () => {
  const without = ALL_PLAYBOOKS.flatMap((p) => (playbookRisks(ev(p.type)) || { items: [] }).items
    .filter((r) => /allerg/i.test(r.trigger) && !/smoke/i.test(r.trigger) && !/At the first sign of a severe reaction, use their epinephrine and call 911/.test(r.mitigation))
    .map((r) => `${p.type}: ${r.id}`));
  expect(without).toEqual([]);
});

test('U2: the crab steaming step throws out dead crabs and keeps live and cooked apart', () => {
  expect(byId('Crab Feast', 't_steam_self')).toMatch(/throw out dead crabs before cooking.*live and cooked crabs apart/i);
});

test('U4: an allergy portion gets its own clean pot, and the guest sits away from the steam', () => {
  for (const [type, id] of [['Low Country Boil', 'r_allergy'], ['Low Country Boil', 'allergy'], ['Crawfish Boil', 'r_allergy']]) {
    expect(byId(type, id)).toMatch(/separate clean pot.*away from.*steam/i);
  }
});

test('U5: a boat or pool day has a water line (CDC)', () => {
  expect(risk('Bachelorette Party', 'r_water', { vibe: 'Boat/pool day + night out' })).toMatch(/before any drinks.*life jackets/i);
  expect(risk('Bachelorette Party', 'r_water', { vibe: 'Dinner + drinks' })).toBe('');
});

test('U7 and U8: fish has a doneness test and unopened clams are thrown out (FDA)', () => {
  expect(byId('Fish Fry', 't_fry')).toMatch(/145°F.*fork/);
  expect(byId('Low Country Boil', 'p_addins')).toMatch(/cracked.*do not open/i);
});

test('U9: the pregnancy-safe words name deli meat and smoked fish', () => {
  expect(hits(ALL, (s) => /^Pregnancy-safe \(/.test(s) && !(/deli meat/.test(s) && /smoked fish/.test(s)))).toEqual([]);
  expect(byId('Gender Reveal', 'p_snacks')).toMatch(/deli.*165°F.*smoked fish/i);
});

test('U10, U11, U12, U13: smoker attended, fryer 10 feet, ABC or BC, day-ahead stew chilled and reheated', () => {
  expect(byId('Juneteenth Cookout', 'p_brisket')).toMatch(/stay with the smoker.*oven/i);
  for (const id of ['t_fryer_safety', 'fire']) expect(byId('Thanksgiving Hosting', id)).toMatch(/at least 10 feet/);
  expect(byId('Thanksgiving Hosting', 'r_fryer')).toMatch(/10\+ ft from house and eaves/);
  expect(byId('Thanksgiving Hosting', 'r_fryer')).toMatch(/NFPA calls oil fryers unsafe/);
  expect(hits(ALL, (s) => /class B\b/i.test(s))).toEqual([]);
  expect(byId('Ethiopian Coffee Ceremony', 't_cook')).toMatch(/within 2 hours.*165°F/);
});

// ── food that waits OUT before anyone eats it (audit b3 round 2, R1) ─────────
// The same two hours, on the other side of the doors.
const sched = (type) => Object.values(pb(type).schedules).flat();
const atOf = (type, re) => mins((sched(type).find((r) => re.test(r.what || '')) || {}).when);

test('R1: Thanksgiving casseroles come out within two hours of the oven, and the grazing table near arrival (FSIS)', () => {
  const out = atOf('Thanksgiving Hosting', /casseroles come out now/i);
  const cooked = atOf('Thanksgiving Hosting', /casseroles in\b/i);
  expect(cooked - out).toBeGreaterThan(0);
  expect(cooked - out).toBeLessThanOrEqual(120);
  expect(atOf('Thanksgiving Hosting', /grazing table out/i)).toBeGreaterThanOrEqual(-30);
  expect(sched('Thanksgiving Hosting').find((r) => /^Dinner:/.test(r.what)).what).toMatch(/grazing food back somewhere cold/i);
});

test('R1 twins: nothing plated or built hours ahead is left out, and nothing is tempered on the counter', () => {
  const EARLY_OUT = /plate (the )?food\b|build (the |a )?(grazing )?board|plate the grazing|stage (food|platters) (on|for) the grazing|set the grazing table|set the board out|pull the board/i;
  const early = ALL_PLAYBOOKS.flatMap((p) => [...Object.values(p.schedules || {}).flat(), ...(p.tasks || [])]
    .filter((r) => { const t = r.what || r.label || ''; const at = mins(r.when); return at != null && at <= -45 && EARLY_OUT.test(t) && !/refrigerat|\bcold\b/i.test(t); })
    .map((r) => `${p.type}: ${r.when} ${(r.what || r.label).slice(0, 80)}`));
  expect(early).toEqual([]);
  expect(hits(ALL, (s) => /to temper\b|bring proteins to room temp/i.test(s))).toEqual([]);
});

// ── the safety review of 12/31/2026 (REVIEW-safety-facts.md) ────────────────

test('F1: every step for a fire at a fryer, burner or grill says to call 911 (CPSC, NFPA, burner manual)', () => {
  const missing = [];
  for (const p of ALL_PLAYBOOKS) {
    for (const c of (p.contingencies || []).filter((x) => /^r_(hotoil|burner|fryer|grill)/.test(x.when))) {
      if (/flare|catches fire|boils over/i.test(c.plan) && !/call 911/i.test(c.plan)) missing.push(`${p.type}: ${c.id}`);
    }
  }
  for (const p of ALL_PLAYBOOKS) {
    for (const r of (playbookRisks(ev(p.type, { turkey_method: 'Deep-fried outside' })) || { items: [] }).items) {
      if (r.hazard === 'fire' && /fryer|burner|grill/i.test(`${r.id} ${r.trigger}`) && !/call 911/i.test(r.mitigation)) missing.push(`${p.type}: ${r.id}`);
    }
  }
  expect(missing).toEqual([]);
  expect(hits(ALL, (s) => /smother with a metal lid or the/i.test(s))).toEqual([]);
});

// F2-F4: when food FIRST goes out in every kind where the host holds it, in
// minutes from arrival, or the row that says so. A new playbook must be listed.
const FOOD_OUT = {
  Anniversary: /Serve the meal \/ refill/, 'Baby Shower': 0, 'Bachelor Party': /^Food, and water/, 'Bachelorette Party': 0,
  'Get-Together': /Grill starts serving/, Birthday: 0, 'Bridal Shower': 0, 'Card Party': /^Break: food out/,
  'Crab Feast': /crabs hit the table/, 'Crawfish Boil': /First boil/, 'Ethiopian Coffee Ceremony': /snacks go out/,
  'Day Party': /^Food out/, 'Dinner Party': /Plate\/serve appetizer/, 'Engagement Party': /^Passed bites/, 'Fish Fry': /First batch out/,
  'Game Night': 0, 'Gender Reveal': 0, Graduation: /^Food out/, 'Halloween Party': 0, 'Holiday Party': /^Food out/,
  Housewarming: /Grazing table opens/, 'Juneteenth Cookout': /^Blessing, then the meal/, 'Kwanzaa Gathering': /^The meal/,
  'Low Country Boil': /^The dump/, "New Year's Eve Party": 0, 'Pupusa Gathering': /First round/, Repast: /Blessing over the food/,
  'Retirement Party': /Open the buffet/, Reunion: /then the meal/, 'Sunday Dinner': /make plates for the elders/,
  'Sweet 16': /^Food out/, 'The Cookout': /First plates off/, 'Vow Renewal': /Move to the reception/,
  'Watch Party': -30,
  'Memorial dinner': /^Have dinner together/,
};
// These write their own put-away row in their own words.
const OWN_PUT_AWAY = {
  'Thanksgiving Hosting': [/^Dinner:/, /Leftovers packed into send-home/],
  Friendsgiving: [/^Dinner:/, /Leftovers packed within two hours/],
  Brunch: [/buffet opens/, /Leftovers into containers/],
};
// A venue, caterer or vendor holds the food, or the plan serves none.
const NOT_HOST_HELD = ['Wedding', 'Elopement', 'Quinceañera', 'Surprise Proposal', 'Board Meeting', 'Conference', 'Team Retreat', 'Client Dinner', 'Fundraiser / Gala', 'PTA / Booster Fundraiser', 'Group Trip', 'Couples Trip',
  // 1/1/2027: the Shiva plan serves no food of its own; others bring it and no row times a serving (audit 2.1).
  'Shiva'];
const dayRows = (p) => [...Object.values(p.schedules || {}).flat(), ...(p.tasks || [])].map((r) => ({ ...r, t: r.what || r.label || '' }));
const rowAt = (p, re) => mins((dayRows(p).find((r) => re.test(r.t) && mins(r.when) != null) || {}).when);

test('F2-F4: in every kind, food is put away within two hours of first going out, and nothing packs or refreshes it later', () => {
  const bad = [];
  for (const p of ALL_PLAYBOOKS) {
    if (NOT_HOST_HELD.includes(p.type)) continue;
    const own = OWN_PUT_AWAY[p.type];
    const entry = own ? own[0] : FOOD_OUT[p.type];
    const out = typeof entry === 'number' ? entry : entry ? rowAt(p, entry) : null;
    if (out == null) { bad.push(`${p.type}: not listed, or its food-out row is gone`); continue; }
    const step = own ? rowAt(p, own[1]) : mins(((p.tasks || []).find((t) => t.id === 't_food_away') || {}).when);
    if (step == null) { bad.push(`${p.type}: no put-away step`); continue; }
    if (step - out > 120) bad.push(`${p.type}: out ${out}m, put away ${step}m`);
    for (const r of dayRows(p)) {
      const at = mins(r.when);
      if (at == null || at <= step || NOT_PACKING.test(r.t)) continue;
      if (/leftover|to-go (plate|pan|box|container)|plate to take home|make (a |their )?(to-go )?plate|hot food refresh|restock food|^break: (hot )?food/i.test(r.t)) bad.push(`${p.type}: after put-away, ${r.when} ${r.t.slice(0, 60)}`);
    }
  }
  expect(bad).toEqual([]);
  // A day that keeps bringing food out brings it in small waves, each timed.
  expect(sched('Day Party').find((r) => r.when === 'during').what).toMatch(/waves.*within 2 hours/i);
});

// G1 (review round 2): food brought out after a put-away needs its own.
const SERVES_LATER = /food out|first plates|starts serving|second rounds?|last call (at|on) the grill|last round|dessert|\bcake\b|snacks go out|buffet (opens|moves)|the dump|first (batch|round|boil|pour)|second batch|third round|midnight food|grazing table opens|^food\b|everything out|sides( and bread)? out/i;
test('G1: nothing is served after the last put-away, and each serving has one within two hours', () => {
  const bad = [];
  for (const p of ALL_PLAYBOOKS) {
    if (NOT_HOST_HELD.includes(p.type)) continue;
    const own = OWN_PUT_AWAY[p.type];
    const steps = own ? [rowAt(p, own[1])] : (p.tasks || []).filter((t) => /^t_food_away/.test(t.id)).map((t) => mins(t.when));
    for (const r of Object.values(p.schedules || {}).flat()) {
      const at = mins(r.when);
      const t = r.what || r.do || '';
      if (at == null || at < 0 || !SERVES_LATER.test(t)) continue;
      if (!steps.some((s) => s >= at && s - at <= 120)) bad.push(`${p.type}: ${r.when} ${t.slice(0, 60)} (put away ${steps})`);
    }
  }
  expect(bad).toEqual([]);
});

test('F4 twins: no row lays food out well before guests arrive', () => {
  const EARLY = /spread laid out|sides out buffet|set out warm mains|appetizers out|set the food spread|set out food/i;
  const early = ALL_PLAYBOOKS.flatMap((p) => dayRows(p).filter((r) => { const at = mins(r.when); return at != null && at <= -30 && EARLY.test(r.t); }).map((r) => `${p.type}: ${r.when} ${r.t.slice(0, 80)}`));
  expect(early).toEqual([]);
});

test('F5: the reaction line follows the allergy hazard, never smoke', () => {
  const without = []; const wrongly = [];
  for (const p of ALL_PLAYBOOKS) {
    for (const r of (playbookRisks(ev(p.type)) || { items: [] }).items) {
      const said = /At the first sign of a severe reaction, use their epinephrine and call 911/.test(r.mitigation);
      if (r.hazard === 'allergy' && !r.notFoodAllergy && !said) without.push(`${p.type}: ${r.id}`);
      if (/smoke/i.test(r.trigger) && (said || (r.hazard === 'allergy' && !r.notFoodAllergy))) wrongly.push(`${p.type}: ${r.id}`);
    }
  }
  expect({ without, wrongly }).toEqual({ without: [], wrongly: [] });
  // A smoke or pregnancy row filed under the hazard does not stand in for food allergies.
  for (const type of ['Gender Reveal', 'Baby Shower']) {
    expect((playbookRisks(ev(type)).items).map((r) => r.id)).toContain('r_shared_allergy');
  }
});

test('F8: a saved answer that is no longer offered reads as the safe one', () => {
  const read = (type, id, v) => choicePickFor(ev(type, { [id]: v }), id);
  expect(read('Fish Fry', 'cooklocation', 'Carport / open garage (door up)')).toBe('Backyard / driveway');
  expect(read('Ethiopian Coffee Ceremony', 'roast_location', 'Roast outdoors / by an open door')).toBe('Roast outdoors, away from doors and windows');
  expect(read('Ethiopian Coffee Ceremony', 'roast_location', 'Roast indoors with strong ventilation')).toBe('Stovetop roast under a vent hood');
  expect(read('Baby Shower', 'dietary', 'Pregnancy-safe (no raw/soft cheese/high-mercury)')).toMatch(/deli meat or smoked fish/);
  expect(read('Baby Shower', 'dietary', ['Vegan', 'Pregnancy-safe (no raw/soft cheese/high-mercury)'])).toEqual(['Vegan', expect.stringMatching(/smoked fish/)]);
});

test('F10: a step due after guests arrive is not listed as before they arrive', () => {
  for (const type of ['Birthday', 'Ethiopian Coffee Ceremony', 'Sweet 16']) {
    expect(playbookDayOfChecklist(ev(type)).items.filter((i) => /put the food away/i.test(i.label))).toEqual([]);
  }
});

test('F12: every day-of allergy check says to use the epinephrine and call 911', () => {
  const without = ALL_PLAYBOOKS.flatMap((p) => (p.dayOfChecklist || [])
    .filter((i) => /allerg/i.test(i.label) && /epinephrine|nearest ER/i.test(i.detail) && !/At the first sign of a severe reaction, use their epinephrine and call 911/.test(i.detail))
    .map((i) => `${p.type}: ${i.id}`));
  expect(without).toEqual([]);
});

test('F13: reworded faults are caught too', () => {
  const underRoof = (s) => /\b(burner|fryer|steam pot|charcoal)\b/i.test(s) && /patio roof|porch|awning|under (a|the) [a-z ]*roof|in the (living room|kitchen|house|dining room)|indoors/i.test(s) && !/\bnever\b|\bnot\b|\bno\b|\baway from\b|outdoors only|stays? outside/i.test(s);
  expect(hits(sentences, underRoof)).toEqual([]);
  const lateBar = (s) => /\b(last call|close[sd]? the bar|stop (serving|pouring))\b[^.;]*\b(minutes|min)\b[^.;]*\bbefore\b/i.test(s);
  expect(hits(sentences, lateBar)).toEqual([]);
  // The reviewer's three, so the lists themselves cannot quietly narrow.
  expect(underRoof('Set the burner under the patio roof')).toBe(true);
  expect(underRoof('Light the charcoal in the living room')).toBe(true);
  expect(lateBar('Last call twenty minutes before the end')).toBe(true);
});
