// The most dangerous safety lines on the live site (owner-approved build, 12/31/2026).
// Each test reads EVERY playbook, so a twin added later is caught too.
// Pages: CPSC turkey fryer release 2003 and 465, King Kooker boil-burner manual, CDC carbon
// monoxide, NIAAA holiday spirits, FSIS "Big 9" and "Danger Zone".
import { ALL_PLAYBOOKS, choicePickFor } from '../playbooks';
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
  expect(hits(sentences, (s) => /coffee/i.test(s) && claim.test(s) && !/does not sober/i.test(s))).toEqual([]);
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
  const typed = fs.readdirSync(dir).filter((f) => /Leftovers go in the refrigerator|hrow out anything perishable left out/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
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
