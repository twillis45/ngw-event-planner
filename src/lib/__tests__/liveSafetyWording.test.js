// The most dangerous safety lines on the live site (owner-approved build, 12/31/2026).
// Each test reads EVERY playbook, so a twin added later is caught too.
// Pages: CPSC turkey fryer release 2003 and 465, King Kooker boil-burner manual, CDC carbon
// monoxide, NIAAA holiday spirits, FSIS "Big 9" and "Danger Zone".
import { ALL_PLAYBOOKS, choicePickFor, playbookRisks } from '../playbooks';
import { SHARED_SAFETY_RISKS } from '../playbooks/sharedSafety';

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
const ALL = ALL_PLAYBOOKS.flatMap((pb) => strings(pb).map((s) => ({ id: pb.type, s }))).concat(strings(SHARED_SAFETY_RISKS).map((s) => ({ id: 'shared', s })));
const sentences = ALL.flatMap(({ id, s }) => s.split(/(?<=[.;])\s+/).map((t) => ({ id, s: t })));
const hits = (list, test) => list.filter(({ s }) => test(s)).map(({ id, s }) => `${id}: ${s.slice(0, 120)}`);
const pb = (type) => ALL_PLAYBOOKS.find((p) => p.type === type);
const byId = (type, id) => strings([].concat(...Object.values(pb(type)).filter(Array.isArray)).find((r) => r && r.id === id)).join(' ');

test('a cooking-fire step says to call 911', () => {
  for (const [type, id] of [['Fish Fry', 'c_hotoil'], ['Fish Fry', 'r_hotoil'], ['Fish Fry', 'hotoil'], ['Low Country Boil', 'c_burner'], ['Low Country Boil', 'r_burner'], ['Low Country Boil', 'burner'], ['Crawfish Boil', 'c_burner'], ['Thanksgiving Hosting', 'r_fryer']]) {
    expect(`${type} ${id}: ${byId(type, id)}`).toMatch(/call 911/);
  }
  expect(byId('Get-Together', 'r_grillfire')).toMatch(/call 911/);
  expect(SHARED_SAFETY_RISKS.find((r) => r.id === 'r_shared_grill_fire').mitigation).toMatch(/call 911/);
  // Every "what to do" plan for a flare or a flame calls for help.
  const plans = ALL_PLAYBOOKS.flatMap((p) => (p.contingencies || []).filter((c) => /flare|catches fire|grease fire/i.test(c.plan)).map((c) => ({ id: p.type, s: c.plan })));
  expect(plans.length).toBeGreaterThan(2);
  expect(hits(plans, (s) => !/call 911/.test(s))).toEqual([]);
});

test('charcoal is never burned indoors or by a doorway', () => {
  expect(hits(ALL, (s) => /roast indoors with|by an open door|roast[^.]*by the door|silence \(do not remove\)/i.test(s))).toEqual([]);
  expect(byId('Ethiopian Coffee Ceremony', 'r_openflame')).toMatch(/never burn charcoal indoors.*carbon monoxide/i);
});

test('no burner, fryer, steam pot or grill goes under a roof, canopy or garage', () => {
  const thing = /\b(burner|fryer|steam pot|grill(?! master))\b/i;
  const roof = /carport|(?<!chairs\/)canopy|garage|under cover|deck cover|overhang|sheltered|covered spot/i;
  const refused = /\bnever\b|\bstays? (outside|in the open)\b|\baway from\b/i;
  expect(hits(sentences, (s) => thing.test(s) && roof.test(s) && !refused.test(s))).toEqual([]);
  expect(hits(ALL, (s) => /open garage/i.test(s))).toEqual([]);
});

test('a saved pick of a retired unsafe option reads as the safe one', () => {
  const pick = (type, id, v) => choicePickFor({ id: 'e', type, date: '2027-06-12', foodChoices: { [id]: v } }, id);
  expect(pick('Ethiopian Coffee Ceremony', 'roast_location', 'Roast indoors with strong ventilation')).toBe('Stovetop roast under a vent hood');
  expect(pick('Ethiopian Coffee Ceremony', 'roast_location', 'Roast outdoors / by an open door')).toBe('Roast outdoors, away from doors and windows');
  expect(pick('Fish Fry', 'cooklocation', 'Carport / open garage (door up)')).toBe('Backyard / driveway');
});

test('coffee is never part of getting anyone home', () => {
  const claim = /sober|before driving|getting[- ]home|safe[- ]rides|before the road|with coffee out|road with coffee|coffee poured|for the drivers/i;
  expect(hits(sentences, (s) => /coffee/i.test(s) && claim.test(s) && !/coffee won't sober anyone up/i.test(s))).toEqual([]);
});

test('no plate is called safe, and nuts are not offered, for a restriction nobody asked about', () => {
  expect(hits(ALL, (s) => /universal safe|fruit\/nuts/i.test(s))).toEqual([]);
});

// ── food out no longer than two hours, one above 90°F ───────────────────────
const mins = (when) => {
  const m = /^T0(?:\s*([+-])\s*(?:(\d+):(\d+)|(\d+(?:\.\d+)?)h|(\d+)m))?$/.exec(String(when || ''));
  if (!m) return null;
  const v = m[2] != null ? Number(m[2]) * 60 + Number(m[3]) : m[4] != null ? Number(m[4]) * 60 : Number(m[5] || 0);
  return m[1] === '-' ? -v : v;
};
const SERVES = /food out|first plates|first batch out|first boil|^the dump|^dinner|the meal|blessing, then serve|^seated: first|^serve:|^plates: elders|grill starts serving|crabs hit the table|grazing table opens|^break: (hot )?food|snack \+ drink station|food station \+ bar|first round off|set out warm mains|food and the guessing|^food,|spread open|passed bites|first appetizers|brew; snacks go out/i;
const PACKS = /pack(s|ed)? (all )?(the )?(leftover|pupusas)|leftovers? (to|into) |leftovers (boxed|covered|portioned|pressed)|consolidat\w* (leftovers|food)|(wrap|store|ice down|hand out) (any )?(\w+ )?(leftover)|leftovers \+|to-go (plate|pan|box|container)|take (a )?plates? (of|home)|pressing plates|home with a plate|food away/i;
const NOT_PACKING = /containers (stacked|you already bought)|shop for|buy or set aside|leftover (midnight|candy)|party leftover|ready the to-go|leftover cake|midnight food away|drinks, /i;
const SAID = /within 2 hours of the food going out \(1 hour above 90°F\)/;
const firstOut = (p) => Math.min(...rows(p).filter((r) => SERVES.test(r.what || '')).map((r) => mins(r.when)).filter((v) => v != null && v >= -30));

test('every row that packs food is within two hours of the food going out', () => {
  const late = [];
  for (const p of ALL_PLAYBOOKS) {
    const packing = rows(p).filter((r) => { const t = r.what || r.label; return PACKS.test(t) && !NOT_PACKING.test(t) && mins(r.when) > 0; });
    const served = firstOut(p);
    if (!packing.length) continue;
    if (!Number.isFinite(served)) { late.push(`${p.type}: packs food but no row says when it goes out`); continue; }
    for (const r of packing) if (mins(r.when) - served > 120) late.push(`${p.type}: out ${served}m, ${r.when} ${(r.what || r.label).slice(0, 60)}`);
  }
  expect(late).toEqual([]);
});

test('every plan that serves food says when the leftovers go cold, on a row inside the window', () => {
  const missing = [];
  for (const p of ALL_PLAYBOOKS) {
    const served = firstOut(p);
    const clears = rows(p).some((r) => /leftover(?! cake)|anything perishable left out/i.test(r.what || r.label));
    if (!Number.isFinite(served) || !clears) continue;
    const inWindow = (r) => mins(r.when) > 0 && mins(r.when) <= served + 120;
    const said = rows(Object.values(p.schedules || {})).some((r) => (SAID.test(r.what || '') && mins(r.when) <= served + 120)
      // or a put-away row that is itself inside the window.
      || (inWindow(r) && PACKS.test(r.what || '') && !NOT_PACKING.test(r.what || '')) || (inWindow(r) && /within two hours of (dinner|serving)/i.test(r.what || '')));
    if (!said) missing.push(p.type);
  }
  expect(missing).toEqual([]);
});

// A row's wording for a particular answer replaces its default, so each one says it too.
test('every answer wording of a put-away row keeps the put-away line', () => {
  const PUT_AWAY = /within 2 hours of the food going out \(1 hour above 90°F\)|anything perishable left out over 2 hours \(1 hour above 90°F\)/i;
  let read = 0;
  const dropped = [];
  for (const p of ALL_PLAYBOOKS) {
    for (const r of rows(p)) {
      if (!PUT_AWAY.test(r.what || r.label)) continue;
      for (const [id, map] of Object.entries(r.copyByAnswer || {})) {
        for (const [answer, words] of Object.entries(map)) {
          const t = typeof words === 'string' ? words : (words && (words.what || words.label));
          if (t == null) continue;
          read += 1;
          if (!PUT_AWAY.test(t)) dropped.push(`${p.type} ${r.when} ${id}=${answer}: ${t.slice(0, 70)}`);
        }
      }
    }
  }
  expect(dropped).toEqual([]);
  expect(read).toBeGreaterThan(3);
});

test('each put-away line is written once, in sharedSafety.js', () => {
  const fs = require('fs'); const path = require('path');
  const dir = path.join(__dirname, '../playbooks/data');
  const typed = fs.readdirSync(dir).filter((f) => /Leftovers in the fridge|oss anything perishable left out/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
  expect(typed).toEqual([]);
});

test('nothing is plated hours ahead and left out, and nothing is tempered on the counter', () => {
  const EARLY_OUT = /plate (the )?food\b|build (the |a )?(grazing )?board|plate the grazing|stage (food|platters|the grazing)|set the grazing table|set the board out|grazing table out|casseroles out/i;
  const early = ALL_PLAYBOOKS.flatMap((p) => rows(p)
    .filter((r) => { const t = r.what || r.label; return mins(r.when) <= -45 && EARLY_OUT.test(t) && !/refrigerat|\bcold\b/i.test(t.replace(/lose their chill/i, '')); })
    .map((r) => `${p.type}: ${r.when} ${(r.what || r.label).slice(0, 80)}`));
  expect(early).toEqual([]);
  expect(hits(ALL, (s) => /to temper\b|proteins to room temp|come to room temp/i.test(s))).toEqual([]);
});

// ── the owner's approved wording (WORDING.md, approved 12/31/2026) ──────────
const APPROVED = {
  "Crawfish boil, burner risk": "Set the burner on level ground well away from the house, don’t overfill the pot, and never leave it alone. Keep kids and pets well back; if it catches fire, get everyone away and call 911 now.",
  "Thanksgiving, casseroles": "Casseroles come out now, one hour before they go in; potatoes on to boil; check the bird's temperature against the map, and if dinner has to slip, call it now",
  "Get-Together (backyard BBQ), grill risk": "Grill outdoors only, well away from house, deck rails and eaves, kids and pets 3 feet back. Scrape the grease first and never leave it lit and alone; if it catches fire, get everyone away and call 911 now.",
  "Get-Together, rain plan": "Pop the canopy or move indoors, and tell guests that morning. The grill never goes under any roof, canopy, carport, pavilion, deck or garage; if it rains, use the oven.",
  "Get-Together, 5 hours before": "Keep meat and fish cold until they hit the grill; check your fuel",
  "The Cookout, rain plan": "Pop the canopies or move the spread indoors, and tell the family that morning. The grill never goes under any roof, canopy, carport, pavilion, deck or garage; if it rains, use the oven. The function still happens.",
  "The Cookout, to-go containers": "Foil pans and to-go containers out so everybody can make a plate",
  "The Cookout, main service": "Sides out, grill going for seconds, to-go containers out",
  "Every other event with a grill (shared risk)": "Set the grill well away from the house, deck railings and branches, kids and pets 3 feet back. Stay with it while lit; lid on a grease fire, never water, and if it spreads, get everyone away and call 911 now.",
  "Crab feast, rain plan": "Turn off the burner and the gas. The steam pot never goes under any roof, canopy, carport, pavilion, deck or garage. Move the table under cover and steam again after the rain; a little rain never stopped a crab feast.",
  "Crawfish boil, pot trouble": "If anything catches fire, get everyone away and call 911 now. If it only boils over, cut the propane, step back and don't reach over it. Lower the heat before the sack goes in so it doesn't surge. Cool a burn under running water and get care.",
  "Low country boil, burner risk": "Set the burner on level ground well away from the house, fill the pot two-thirds at most and stay with it. Full tank plus a spare, kids and pets back; if it catches fire, get everyone away and call 911 now.",
  "Low country boil, rain risk": "The burner never goes under any roof, canopy, carport, pavilion, deck or garage. Have a rain date and an indoor table spot.",
  "Low country boil, burner trouble": "If the burner flares or anything catches fire, get everyone away and call 911 now. Never use water. If the pot only boils over, cut the propane. Cool a burn under running water and get care. If the tank runs low, swap in the spare; gas stations and hardware stores exchange them.",
  "Low country boil, rain plan": "Cover the pot; turn off the burner and the gas. The burner never goes under any roof, canopy, carport, pavilion, deck or garage. Move the table under cover; if it's a washout, use the rain date.",
  "Low country boil, burner check": "Burner on level, steady ground, away from the house and overhangs. Fill the pot two-thirds at most so it can't boil over the flame; never leave it alone. Heat gloves, long paddle, two hands on the hot basket. Class B extinguisher in reach, full tank plus a spare. If it catches fire, get everyone away and call 911 now.",
  "Low country boil, weather check": "The burner never goes under any roof, canopy, carport, pavilion, deck or garage. Cover the table and set a rain date.",
  "Fish fry, hot oil risk": "Fry on level ground 10+ feet from the house, never under any roof, canopy, carport, pavilion, deck or garage, and stay with it. Fish fully thawed and dry; if it catches fire, get everyone away and call 911 now.",
  "Fish fry, oil trouble": "If the oil flares or catches fire, get everyone away and call 911 now. Never use water. If it's too full, stop adding fish and let it settle. Cool a burn under running water and get care.",
  "Fish fry, fryer check": "Fryer on level ground, well away from house, deck and overhangs. Never overfill it or leave it alone. Class B/K extinguisher and metal lid in reach. If the oil catches fire, get everyone away and call 911 now; never use water. Long tools, heat gloves, fish patted dry.",
  "Thanksgiving, turkey fryer risk": "NFPA calls oil fryers unsafe; try the oven. Or fry on level ground 10+ ft from house and eaves, thawed dry bird, burner off to add it, sober adult by it; if it catches fire, get everyone away and call 911 now.",
  "Thanksgiving, leftovers": "Pack leftovers within 2 hours of serving (1 hour above 90°F), and send everyone home with a plate",
  "Thanksgiving, grazing table out": "Mash done and held warm; gravy finished with the drippings; rolls in for ten minutes; grazing table out",
  "Thanksgiving, dinner": "Dinner: everything on the table at once. Carve, sauce boats out, grazing food back in the fridge or on ice, then sit down yourself. Leftovers in the fridge or on ice within 2 hours of the food going out (1 hour above 90°F). Pack to-go plates by then.",
  "Ethiopian coffee, charcoal risk": "Never burn charcoal indoors, in a garage or near a doorway: it gives off carbon monoxide you can't smell. Set the brazier somewhere steady and heatproof, out of foot traffic, and stay with it, a lid, water or extinguisher in reach.",
  "Ethiopian coffee, smoke risk": "Never burn charcoal indoors, in a garage or near a doorway. On the stovetop, run the vent hood, crack windows, warn smoke-sensitive guests; keep incense light.",
  "Ethiopian coffee, if flame is unsafe": "Never burn charcoal indoors, in a garage or near a doorway. Indoors, use the stovetop; with charcoal, roast and brew outdoors, then bring the jebena in to pour.",
  "Ethiopian coffee, if smoke builds": "If smoke builds up, stop, open doors and windows, run fans, finish outdoors. Never silence a detector.",
  "Ethiopian coffee, 30 minutes before": "Light the charcoal brazier outdoors and let it ash over; roasting pan, mortar/grinder and incense on a heatproof surface",
  "Dinner party, surprise allergy": "Ask what they can't eat and check dishes and labels together. The veg main may work, but isn't safe for every allergy. Not sure? Offer sealed food with a label they can read.",
  "Holiday party, surprise allergy": "Ask what they can't eat and check dishes and labels together. The veg + GF station isn't safe for every allergy. Not sure? Offer sealed food with a label they can read.",
  "Holiday party, coffee": "A nice way to close the night. Coffee won't sober anyone up; only time does.",
  "New Year's Eve, water and coffee": "Water out all night. Coffee won't sober anyone up; only time does.",
  "Juneteenth, food safety": "Name a cooler captain. Potato salad, mac and deviled sides stay on ice; nothing perishable out past 2 hours (1 hour above 90°F), so set a toss time. Separate platters and utensils for raw and cooked meat; chicken to 165°F.",
  "Housewarming, the board": "Slice baguette, fill snack bowls. The board: keep it cold until guests arrive",
  "Bachelorette, set the table": "Sash/banner/photo-wall up; grazing table + bar set, cocktail dispenser out. Food: keep it cold until guests arrive",
  "Day party, 3 hours before": "Finish garnishes; plate the grazing platters and keep them cold; charge the backup speaker",
  "Engagement party, 1 hour before": "Finish garnishes; plate the grazing station and keep it cold; set app trays for batch baking",
  "Dinner party, 1 hour before": "Reheat the make-ahead dishes; keep meat and fish cold until they cook"
};
const everyText = () => ALL.map(({ s }) => s);
const REACTION = 'At the first sign of a severe reaction, use their epinephrine and call 911.';

test('every approved line reads exactly as the owner approved it', () => {
  const all = everyText();
  expect(Object.entries(APPROVED).filter(([, words]) => !all.includes(words)).map(([where]) => where)).toEqual([]);
});

test('each shared line is written once, in sharedSafety.js, with the approved words', () => {
  const shared = require('../playbooks/sharedSafety');
  expect([shared.PUT_AWAY_BY, shared.TOSS_LATE, shared.KEEP_COLD, shared.ROOF_LIST, shared.FIRE_LINE, shared.NO_CHARCOAL, shared.COOL_BURN, shared.NO_SOBER, shared.ASK_CANT_EAT, shared.SEALED_IF_UNSURE, shared.ALLERGY_REACTION_LINE]).toEqual([
    'Leftovers in the fridge or on ice within 2 hours of the food going out (1 hour above 90°F). Pack to-go plates by then.',
    'toss anything perishable left out over 2 hours (1 hour above 90°F)',
    'keep it cold until guests arrive',
    'any roof, canopy, carport, pavilion, deck or garage',
    'get everyone away and call 911 now',
    'Never burn charcoal indoors, in a garage or near a doorway',
    'Cool a burn under running water and get care.',
    "Coffee won't sober anyone up; only time does.",
    "Ask what they can't eat and check dishes and labels together.",
    'Not sure? Offer sealed food with a label they can read.',
    REACTION,
  ]);
  const fs = require('fs'); const path = require('path');
  const dir = path.join(__dirname, '../playbooks/data');
  const typed = /keep it cold until guests|pavilion, deck or garage|call 911 now|Never burn charcoal|Cool a burn under|sober anyone up|check dishes and labels together|label they can read|first sign of a severe|in the fridge or on ice within|oss anything perishable/i;
  expect(fs.readdirSync(dir).filter((f) => typed.test(fs.readFileSync(path.join(dir, f), 'utf8')))).toEqual([]);
});

test('every food-allergy risk a host reads ends with the epinephrine and 911 line, and no other risk does', () => {
  const without = []; const wrongly = []; let read = 0;
  for (const p of ALL_PLAYBOOKS) {
    const own = new Set((p.risks || []).filter((r) => r.notFoodAllergy).map((r) => r.id));
    for (const r of (playbookRisks({ id: 'w', type: p.type, date: '2027-07-10', guestCount: 30, indoorOutdoor: 'outdoor' }) || {}).items || []) {
      const said = r.mitigation.endsWith(REACTION);
      if (r.hazard === 'allergy' && !own.has(r.id)) { read += 1; if (!said) without.push(`${p.type}: ${r.id}`); }
      else if (said) wrongly.push(`${p.type}: ${r.id}`);
    }
  }
  expect(without).toEqual([]);
  expect(wrongly).toEqual([]);
  expect(read).toBeGreaterThan(30);
  expect(pb('Baby Shower').risks.find((r) => r.id === 'r_dietary').notFoodAllergy).toBe(true);
  expect(pb('Gender Reveal').risks.find((r) => r.id === 'r_smoke_health').notFoodAllergy).toBe(true);
});

test('no charcoal disc is listed for the incense', () => {
  expect(hits(ALL, (s) => /charcoal disc/i.test(s))).toEqual([]);
  expect(require('fs').readFileSync(require('path').join(__dirname, '../knowledge/storeUnitMap.js'), 'utf8')).not.toMatch(/charcoal disc/i);
});

// ── the four fire fixes, as a host reads them (owner, 12/31/2026) ───────────
test('each fire fix a host reads fits two sentences and 250 characters and says to call 911', () => {
  for (const [type, id, foodChoices] of [['Fish Fry', 'r_hotoil'], ['Crawfish Boil', 'r_burner'], ['Low Country Boil', 'r_burner'], ['Thanksgiving Hosting', 'r_fryer', { turkey_method: 'Deep-fried outside' }]]) {
    const row = playbookRisks({ id: 'f', type, date: '2027-11-25', guestCount: 20, foodChoices }).items.find((r) => r.id === id);
    expect(`${type}: ${row.mitigation}`).toMatch(/get everyone away and call 911 now\.$/);
    expect(row.mitigation.length).toBeLessThanOrEqual(250);
    expect(row.mitigation.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).length).toBeLessThanOrEqual(2);
  }
});

test('the turkey fryer warning names its two pages', () => {
  const { FIRE_SAFETY_SOURCES } = require('../knowledge/fireSafetyContext');
  const row = pb('Thanksgiving Hosting').risks.find((r) => r.id === 'r_fryer');
  expect(row.sources).toEqual(['usfa-turkey-fryer', 'nfpa-thanksgiving']);
  for (const id of row.sources) expect((FIRE_SAFETY_SOURCES[id] || {}).url).toMatch(/^https:/);
  expect(FIRE_SAFETY_SOURCES['nfpa-thanksgiving'].claim).toMatch(/turkey fryers are not safe/i);
});
