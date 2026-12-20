// ─── THE KIND OF PLACE HAS ONE READER ────────────────────────────────────────
// NYE-25 walkthrough triage (12/16/2026), root A1. `venueFor().kind` says only
// home or venue; the restaurant/bar/hotel/hall words lived in knownFacts as a
// second reader, and five comparisons asked `venueFor().kind` for a kind it
// never returned. The kind of place is now `venueFor().placeKind`, and
// knownFacts.venueKindOf reads it instead of keeping a copy.
import fs from 'fs';
import path from 'path';
import { venueFor, VENUE_KINDS } from '../venueFor';
import { venueKindOf, placeKindOfName } from '../knownFacts';
import { playbookRisks } from '../playbooks';
import { placeIsOutdoors, outdoorsGuess, derivePlaceIntelligence } from '../placeIntelligence';

const HARBOR = { recordKind: 'host_event', type: 'Dinner Party', venue: 'Harbor Grill, Birch Room, 110 King St, Alexandria, VA', venueKind: 'venue' };

describe('venueFor and venueKindOf agree', () => {
  test('a restaurant by name', () => {
    expect(venueFor(HARBOR).placeKind).toBe('restaurant');
    expect(venueKindOf(HARBOR).kind).toBe('restaurant');
  });
  test('the kind words have one home: knownFacts reads venueFor', () => {
    for (const name of ['Pratt Street Ale House', 'The Graduate Hotel', 'Elks Lodge Ballroom', 'Riverside Park', 'Sandy Point Beach', 'City Hall', 'Backyard']) {
      const ev = { venue: name, venueKind: 'venue' };
      expect(venueFor(ev).placeKind).toBe(placeKindOfName(name));
    }
  });
  test('a home is a home, a backyard is a backyard, nothing said is null', () => {
    expect(venueFor({ venue: 'Home', venueKind: 'home' }).placeKind).toBe('home');
    expect(venueFor({ venue: 'Backyard', venueKind: 'home' }).placeKind).toBe('backyard');
    expect(venueFor({ venue: 'The Vault', venueKind: 'venue' }).placeKind).toBeNull();
    expect(venueFor({}).placeKind).toBeNull();
    expect(venueFor({ venue: 'TBD', venueKind: 'venue' }).placeKind).toBeNull();
  });
  test('kind stays the home carve-out: home or venue — or null while unanswered', () => {
    expect(venueFor(HARBOR).kind).toBe('venue');
    expect(venueFor({ recordKind: 'host_event' }).kind).toBeNull();
    expect(venueFor({ venue: 'Home', venueKind: 'home' }).kind).toBe('home');
  });
});

describe('the five reads that could never be true now answer', () => {
  const food = { type: 'Dinner Party', guestCount: 12, guests: 12, date: '2027-03-12', startTime: '18:00' };
  const ids = (ev) => (playbookRisks(ev) || { items: [] }).items.map((r) => r.id);
  test('cleanup falls on the host at home, not in a restaurant (hostsSpace)', () => {
    expect(ids({ ...food, venue: 'Home', venueKind: 'home', venueCity: 'Alexandria', venueState: 'VA' })).toContain('r_common_cleanup');
    expect(ids({ ...food, ...HARBOR })).not.toContain('r_common_cleanup');
  });
  test('a hotel and a restaurant do not hand cleanup to the host; a hall does', () => {
    expect(ids({ ...food, venue: 'The Graduate Hotel', venueKind: 'venue' })).not.toContain('r_common_cleanup');
    expect(ids({ ...food, venue: 'Elks Lodge Ballroom', venueKind: 'venue' })).toContain('r_common_cleanup');
  });
  test('a place whose kind is outdoors is outdoors (placeIsOutdoors, outdoorsGuess)', () => {
    // "Coast" reads as a beach in the one vocabulary; no outdoor keyword in the weather module names it.
    expect(placeIsOutdoors({ venue: 'Gold Coast Retreat', venueKind: 'venue' })).toBe(true);
    expect(placeIsOutdoors({ venue: 'Sandy Point Beach', venueKind: 'venue' })).toBe(true);
    expect(placeIsOutdoors({ venue: 'Harbor Grill', venueKind: 'venue' })).toBe(false);
    // the host's own answer still outranks the kind
    expect(placeIsOutdoors({ venue: 'Gold Coast Retreat', venueKind: 'venue', indoorOutdoor: 'indoor' })).toBe(false);
    expect(outdoorsGuess({ venue: 'Gold Coast Retreat', venueKind: 'venue' })).toBeTruthy();
    expect(outdoorsGuess({ venue: 'Harbor Grill', venueKind: 'venue' })).toBeNull();
  });
});

// The ratchet: nobody compares venueFor's home/venue `kind` to a kind it does not
// return. (The comparisons read `placeKind`, which does return them.)
describe('nothing asks venueFor().kind for a kind it never returns', () => {
  const root = path.join(__dirname, '..', '..', '..');
  const walk = (dir, out = []) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) { if (!/node_modules|__tests__|testUtils|dist|build/.test(f.name)) walk(p, out); }
      else if (/\.(js|jsx|mjs)$/.test(f.name) && !/\.test\./.test(f.name) && f.name !== 'App.js') out.push(p);
    }
    return out;
  };
  const files = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'hostv2', 'src'))];
  const ALLOWED = new Set(VENUE_KINDS.filter((k) => !k.stores).map((k) => k.value)); // the stored kinds of the one list ('public' is a type, read as placeType); `null` (unanswered) is no string literal
  // Names bound to a venueFor() result in a file, and the places they are read.
  const offenders = (src) => {
    const bound = new Set(['venueFor\\([^)]*\\)']);
    for (const m of src.matchAll(/\b(?:const|let)\s+(\w+)\s*=\s*(?:\w+\.)?venueFor\(/g)) bound.add(m[1]);
    const out = [];
    for (const b of bound) {
      const re = new RegExp('(?:' + b + ')\\.kind\\b([^\\n]{0,80})', 'g');
      for (const m of src.matchAll(re)) {
        const tail = m[1];
        const lits = [...tail.matchAll(/'([a-z]+)'/g)].map((x) => x[1]);
        const compared = /^\s*(?:===|!==|==|!=)/.test(tail) || /\.includes\(\s*$/.test(src.slice(Math.max(0, m.index - 12), m.index + 1));
        const inList = /\[[^\]]*\]\.includes\(\s*$/.test(src.slice(Math.max(0, m.index - 60), m.index));
        if ((compared || inList)) {
          const before = src.slice(Math.max(0, m.index - 60), m.index);
          const listLits = inList ? [...before.matchAll(/'([a-z]+)'/g)].map((x) => x[1]) : [];
          const bad = [...lits, ...listLits].filter((l) => !ALLOWED.has(l));
          if (bad.length) out.push(`${b}.kind vs ${bad.join(',')}`);
        }
      }
    }
    return out;
  };
  test('every comparison is to home or venue', () => {
    const found = [];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      if (!/venueFor/.test(src)) continue;
      const o = offenders(src);
      if (o.length) found.push(`${path.relative(root, f)}: ${o.join('; ')}`);
    }
    expect(found).toEqual([]);
  });
  test('the ratchet sees a bad comparison (red-proof)', () => {
    expect(offenders("const vf = venueFor(ev);\nif (vf.kind === 'restaurant') {}")).toEqual(['vf.kind vs restaurant']);
    expect(offenders("x = ['restaurant','hotel'].includes(venueFor(event).kind)").length).toBe(1);
    expect(offenders("const vf = venueFor(ev);\nif (vf.kind === 'home') {}")).toEqual([]);
  });
});

describe('the space checks ask a restaurant its own questions (NYE-25 #11)', () => {
  const rules = (ev) => derivePlaceIntelligence(ev).sections.find((x) => x.key === 'rules');
  test('a restaurant is asked about the room, the minimum, the deposit and the end', () => {
    expect(rules(HARBOR).detail).toMatch(/room fee.*minimum.*deposit.*ends/i);
  });
  test('another kind of venue keeps the general ask', () => {
    expect(rules({ ...HARBOR, venue: 'Elks Lodge Ballroom' }).detail).toMatch(/decor limits/i);
  });
  test('at home there are no venue rules to ask', () => {
    expect(rules({ venue: 'Home', venueKind: 'home' }).state).toBe('na');
  });
});
