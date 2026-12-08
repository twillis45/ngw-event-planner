/* ─── ONE MAP TURNS ENGINE IDS INTO HOST COPY ───────────────────────────────
 *
 * C3 replaced raw `{c.id}` with a label lookup on the plan-parts list, and the
 * commit message said the map had been "hoisted to module scope". A review
 * bench opened it and that was false: the ORIGINAL in-render map was still
 * there, and what I had actually added was a SECOND copy. The built bundle
 * carried "Where it happens" twice.
 *
 * The two agreed wherever they overlapped, which is why nothing looked wrong.
 * They did not overlap everywhere: the in-render copy had 15 keys and the new
 * one 18, so `lodging`, `budget` and `moment` fell through the capitalize
 * fallback and rendered as "Lodging" / "Budget" / "Moment" — raw engine ids as
 * host copy, which is the exact defect C3 was written to remove, still
 * shipping one screen over from the fix.
 *
 * So this gate is not "a map exists". It is TWO claims that together are the
 * thing that broke: there is exactly ONE map, and it covers every id the
 * engine can emit.
 */
const fs = require('fs');
const path = require('path');

const SHELL = fs.readFileSync(path.join(__dirname, '../../../hostv2/src/HostShellV2.jsx'), 'utf8');
const ENGINE = fs.readFileSync(path.join(__dirname, '../phaseProgress.js'), 'utf8');
const DIRECTORY = fs.readFileSync(path.join(__dirname, '../sectionDirectory.js'), 'utf8');
const ORIENTATION = fs.readFileSync(path.join(__dirname, '../eventOrientation.js'), 'utf8');
// Since 12/6/2026 the one map lives in lib/sectionDirectory (PART_LABELS), so
// the sidebar's doors and the progress bar's parts read the same names; the
// shell's AREA_LABELS is that map, imported.
const { PART_LABELS, SECTION_LABELS, sectionGroups } = require('../sectionDirectory');

const areaLabelKeys = () => (PART_LABELS && typeof PART_LABELS === 'object' ? Object.keys(PART_LABELS) : null);

// The engine names a part two ways: `add('<id>', …)` for the standing plan
// dimensions and a literal `id: '<id>'` for the phase cues. Both reach the
// same rows, so both have to be covered.
const emittedIds = () => [...new Set([
  ...[...ENGINE.matchAll(/add\('([a-z-]+)'/g)].map((m) => m[1]),
  ...[...ENGINE.matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]),
])];

describe('one map turns engine ids into host copy', () => {
  // PREMISE FIRST. Both halves below are regex censuses over source text, and
  // a regex that matches nothing passes every assertion built on it. This is
  // the failure that let a corpus sweep in this same repo scan an empty list
  // and report clean while an offender sat in it.
  test('(premise) both censuses actually found something', () => {
    const keys = areaLabelKeys();
    // No message argument: this repo's jest `expect` takes exactly one, and
    // passing a label the way Playwright allows throws before it asserts.
    expect(keys).not.toBeNull();
    expect(keys.length).toBeGreaterThanOrEqual(15);
    expect(emittedIds().length).toBeGreaterThanOrEqual(10);
  });

  test('every id the engine can emit has host copy', () => {
    const keys = new Set(areaLabelKeys());
    const missing = emittedIds().filter((id) => !keys.has(id) && id !== 'ros-next');
    // `ros-next` is excluded by name, not by accident: it ships its own
    // `label`, so it never reaches the lookup.
    expect(missing).toEqual([]);
  });

  test('THE POINT: there is exactly one such map in the shell', () => {
    // The fallback expression is the map's signature — it is what a lookup
    // does when it misses, and a second map means a second fallback.
    // Matches both the bare `id.charAt(0)` form and the `String(id).charAt(0)`
    // form — the deleted copy used the first and the survivor uses the second,
    // and a regex that only knew one of them read 0 and failed for the wrong
    // reason the first time this gate ran.
    const fallbacks = SHELL.match(/(?:String\()?id\)?\.charAt\(0\)\.toUpperCase\(\)/g) || [];
    expect(fallbacks.length).toBe(1);

    // And named from the other direction, so a copy written WITHOUT the
    // fallback still fails: `venueaddress` is a key no other kind of object in
    // this shell carries.
    // Since 12/6/2026 the one map is in lib/sectionDirectory: none in the
    // shell, none in the orientation engine's old DIMENSION_LABELS, one there.
    const count = (src) => (src.match(/venueaddress\s*:/g) || []).length;
    expect([count(SHELL), count(ORIENTATION), count(DIRECTORY)]).toEqual([0, 0, 1]);
  });
});

// ─── ONE NAME PER PART, THE WORD A HOST WOULD SAY (owner, 12/6/2026) ─────────
// "Should match host speak." The progress bar said "Where it happens" over a
// sidebar row "Venue", "Vendors" over "People you're hiring", "Rain plan" over
// "If it rains": two names for one thing, and some of them trade shorthand
// (UX_12 §8). Each part gets one name, and its door, its page title, the ☰
// menu and Your plan say the same, all read from lib/sectionDirectory.
// The names are the owner's list (SECTION_LABELS), read, not retyped: a
// renaming is one edit there. The test's own claim is that every part, its door
// and the screens still agree on that one list.
// The door that holds each part (the test's own map, not the code's).
const DOOR_OF = { location: 'venue', headcount: 'guests', food: 'food', budget: 'budget', vendors: 'vendors', crabs: 'crabs', moment: 'meaning', rain: 'rain', lodging: 'lodging' };
const RULED = Object.fromEntries(Object.entries(DOOR_OF).map(([id, door]) => [id, SECTION_LABELS[door]]));

describe('one name per part, from one place', () => {
  test('each part has the owner’s name, and the door that holds it says the same', () => {
    expect(Object.fromEntries(Object.keys(RULED).map((id) => [id, (PART_LABELS || {})[id]]))).toEqual(RULED);
    // Every door switched on: a trip with stays, crabs, outdoors.
    const rows = sectionGroups({ event: { costSharing: true, lodging: [{ name: 'x' }] }, travel: { relevant: true }, crab: { relevant: true }, outdoor: true })
      .flatMap((g) => g.rows);
    const doors = Object.fromEntries(Object.keys(RULED).map((id) => [id, ((rows.find((r) => r.k === DOOR_OF[id]) || {}).label) || null]));
    expect(doors).toEqual(RULED);
  });

  // Every source file a host screen is built from, comments removed.
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const f = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === '__tests__' || d.name === 'node_modules' ? [] : walk(f);
    return /\.(js|jsx|mjs)$/.test(d.name) ? [f] : [];
  });
  const ROOT = path.join(__dirname, '../../..');
  const SOURCES = [...walk(path.join(ROOT, 'hostv2/src')), ...walk(path.join(ROOT, 'src/lib')), ...walk(path.join(ROOT, 'src/guestsKit'))]
    // The directory is the one place the names live. A playbook's run of show
    // is the event's own content ("The moment" as a cue at T0 +10m), not a
    // part's name.
    .filter((f) => !f.endsWith(path.join('lib', 'sectionDirectory.js')) && !f.includes(path.join('lib', 'playbooks')))
    .map((f) => ({ f: path.relative(ROOT, f), code: fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1') }));

  test('(premise) the census reads the shell and the libraries', () => {
    expect(SOURCES.some((s) => s.f.endsWith('HostShellV2.jsx'))).toBe(true);
    expect(SOURCES.some((s) => s.f.endsWith('eventOrientation.js'))).toBe(true);
    expect(SOURCES.length).toBeGreaterThan(100);
  });

  test('no screen carries its own copy of a part’s name', () => {
    // The names as a whole string or a whole JSX text node. Five names are
    // left out because each is also a plain word or an id a screen uses for
    // something that is not the part: "Budget" (money rows), "Where" (an
    // invite's field), "Guests" (the Guests tab id in a route), "Food" (an item
    // group), "Crabs" (a food word the host says). The retired long names
    // below are swept instead, so an old copy still cannot hide.
    const PLAIN = new Set(['budget', 'venue', 'guests', 'food', 'crabs'].map((door) => SECTION_LABELS[door]));
    const NAMES = Object.values(RULED).filter((n) => !PLAIN.has(n));
    const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const copies = [];
    for (const { f, code } of SOURCES) {
      for (const n of NAMES) {
        const re = new RegExp(`(['"\`])${esc(n)}\\1|>\\s*${esc(n)}\\s*<|=\\s*"${esc(n)}"`, 'g');
        if (re.test(code)) copies.push(f + ': ' + n);
      }
    }
    expect(copies).toEqual([]);
  });

  test('the retired names are gone from every screen', () => {
    // Anywhere in code, prose included: these were only ever names.
    const RETIRED = ['People you’re hiring', 'Make it yours', 'Your money', 'Seafood order', 'Backup plan',
      // The 12/6/2026 renames: the long names the one list replaced.
      'Where it happens', 'Guests & invite', 'Food, drinks & supplies', 'Who you’re hiring', 'Where everyone stays', 'Crab order'];
    // As a whole string only: "the crab order" and "rain plan" are also plain
    // English in a sentence.
    const RETIRED_WHOLE = ['The crab order', 'Rain plan'];
    const left = [];
    for (const { f, code } of SOURCES) {
      for (const n of RETIRED) if (code.includes(n)) left.push(f + ': ' + n);
      for (const n of RETIRED_WHOLE) if (new RegExp(`(['"\`])${n}\\1|>\\s*${n}\\s*<`).test(code)) left.push(f + ': ' + n);
    }
    expect(left).toEqual([]);
  });
});
