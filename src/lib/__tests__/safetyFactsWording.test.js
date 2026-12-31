// What a playbook tells a host about safety says what the pages it cites say
// (second check of 12/31/2026, findings C1-C9). Each test reads EVERY playbook,
// so a twin line added later is caught too.
import { ALL_PLAYBOOKS, playbookDayOfChecklist, playbookRisks } from '../playbooks';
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
  expect(hits(ALL, (s) => /roast indoors with|by an open door|roast[^.]*by the door|silence[^.]*detector/i.test(s))).toEqual([]);
  expect(byId('Ethiopian Coffee Ceremony', 'r_openflame')).toMatch(/outdoors.*carbon monoxide/i);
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
  expect(hits(sentences, (s) => /coffee/i.test(s) && claim.test(s) && !/does not sober/i.test(s))).toEqual([]);
});

test('C4: no plate is called safe for a restriction nobody asked about', () => {
  expect(hits(ALL, (s) => /universal safe|fruit\/nuts|covers most diets/i.test(s))).toEqual([]);
  for (const p of ALL_PLAYBOOKS) {
    for (const c of p.contingencies || []) {
      if (/didn't know|unknown/i.test(`${c.trigger || ''} ${c.plan}`)) expect(`${p.type}: ${c.plan}`).toMatch(/cannot eat.*sealed packaged food/i);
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
const SERVES = /food out|first plates|first batch out|first boil|^the dump|^dinner|the meal|blessing, then serve|^seated: first|^serve:|^plates: elders|grill starts serving|crabs hit the table|buffet (opens|moves)|grazing table opens|^break: (hot )?food|snacks go out|first round off|set out food|food already out|food and the guessing|^food,|spread open/i;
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
    .filter((r) => /allerg/i.test(r.trigger) && !/epinephrine at the first sign and call 911/.test(r.mitigation))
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
  for (const id of ['t_fryer_safety', 'r_fryer', 'fire']) expect(byId('Thanksgiving Hosting', id)).toMatch(/at least 10 feet/);
  expect(byId('Thanksgiving Hosting', 'r_fryer')).toMatch(/NFPA says oil turkey fryers are not safe/);
  expect(hits(ALL, (s) => /class B\b/i.test(s))).toEqual([]);
  expect(byId('Ethiopian Coffee Ceremony', 't_cook')).toMatch(/within 2 hours.*165°F/);
});

// ── food that waits OUT before anyone eats it (audit b3 round 2, R1) ─────────
// The same two hours, on the other side of the doors.
const sched = (type) => Object.values(pb(type).schedules).flat();
const atOf = (type, re) => mins((sched(type).find((r) => re.test(r.what || '')) || {}).when);

test('R1: Thanksgiving casseroles come out within two hours of the oven, and the grazing table near arrival (FSIS)', () => {
  const out = atOf('Thanksgiving Hosting', /casseroles come out/i);
  const cooked = atOf('Thanksgiving Hosting', /casseroles in\b/i);
  expect(cooked - out).toBeGreaterThan(0);
  expect(cooked - out).toBeLessThanOrEqual(120);
  expect(atOf('Thanksgiving Hosting', /grazing table out/i)).toBeGreaterThanOrEqual(-30);
  expect(sched('Thanksgiving Hosting').find((r) => /^Dinner:/.test(r.what)).what).toMatch(/grazing table goes back somewhere cold/i);
});

test('R1 twins: nothing plated or built hours ahead is left out, and nothing is tempered on the counter', () => {
  const EARLY_OUT = /plate (the )?food\b|build (the |a )?(grazing )?board|plate the grazing|stage (food|platters) (on|for) the grazing|set the grazing table|set the board out|pull the board/i;
  const early = ALL_PLAYBOOKS.flatMap((p) => [...Object.values(p.schedules || {}).flat(), ...(p.tasks || [])]
    .filter((r) => { const t = r.what || r.label || ''; const at = mins(r.when); return at != null && at <= -45 && EARLY_OUT.test(t) && !/refrigerat|\bcold\b/i.test(t); })
    .map((r) => `${p.type}: ${r.when} ${(r.what || r.label).slice(0, 80)}`));
  expect(early).toEqual([]);
  expect(hits(ALL, (s) => /to temper\b|bring proteins to room temp/i.test(s))).toEqual([]);
});
