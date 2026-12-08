// ─── ONE READER FOR THE US STATE (owner directive, 12/7/2026) ────────────────
// Class: the same typed place read differently by each door. "Greenbelt, Md"
// kept its ZIP in one place and lost its state in another, because six places
// each kept a state table and a private rule for which spellings count.
// cityText.readState is the ONE reader and its table is the ONE table; this
// file pins every form it accepts and every false positive it refuses, then
// proves each door that used to keep its own copy now agrees with it.
//
// THE POLICY (position matters, case matters, ambiguity matters):
//   - A state is only ever read at the END of the text (optionally followed by
//     a ZIP), or anywhere when a ZIP follows it. Never out of the middle of a
//     street or town name: "Oregon Ave", "Ohio Dr", "Washington St".
//   - A full name ("Maryland", "West Virginia", "District of Columbia") counts
//     in any case. An UPPERCASE code ("MD", "IN") always counts.
//   - A lower or Title-case code ("md", "Md", "mD") counts too ("Md" is how a
//     host types Maryland) unless the code is also an English word ("in",
//     "me", "or", "oh", "hi", "ok"...). Those count only after a comma:
//     "Hall, in" is Indiana, "Hall in" is a preposition.
//   - AP forms ("Penn.", "Calif.", "Mass.", "Wash.") are words without their
//     period, so they need the period, a comma before, or a ZIP after.
//   - Dotted letters count only when AP writes them that way ("N.Y.", "D.C.");
//     "M.D." is a doctor and "P.A." a physician assistant, never a state.
import { readState, parseVenueLocation, US_STATES } from '../cityText';
import { typedPlaceEdit, typedAddressFields } from '../typedPlaceEdit';
import { nominatimToSuggestion, knownStateCode } from '../addressSuggest';

const fs = require('fs');
const path = require('path');

const ST = (text, opts) => { const h = readState(text, opts); return h ? { code: h.code, zip: h.zip } : null; };

describe('readState: every spelling of Maryland, at the end of a typed line', () => {
  test.each([
    ['Greenbelt, MD'], ['Greenbelt, Md'], ['Greenbelt, md'], ['Greenbelt, mD'], ['greenbelt, MD'],
    ['Greenbelt, Md.'], ['greenbelt, md.'], ['Greenbelt, Maryland'], ['Greenbelt, maryland'],
    ['Greenbelt, MARYLAND'], ['Greenbelt Maryland'], ['Greenbelt MD'], ['Greenbelt Md'], ['greenbelt md'],
    ['8100 Example Way, Greenbelt, Md'], ['8100 Example Way, Greenbelt,Md'],
  ])('%s', (line) => {
    expect(ST(line)).toEqual({ code: 'MD', zip: '' });
  });

  test.each([
    ['Greenbelt Md 20770'], ['Greenbelt, Md 20770'], ['Greenbelt, md. 20770'], ['greenbelt, MD 20770'],
    ['Greenbelt, Maryland 20770'], ['Greenbelt MD, 20770'], ['8100 Example Way, Greenbelt, Md. 20770'],
  ])('with a ZIP: %s', (line) => {
    expect(ST(line)).toEqual({ code: 'MD', zip: '20770' });
  });

  test('ZIP+4 reads as its five', () => {
    expect(ST('Greenbelt, MD 20770-1234')).toEqual({ code: 'MD', zip: '20770' });
    expect(ST('Greenbelt, maryland 20770-1234')).toEqual({ code: 'MD', zip: '20770' });
  });

  test('index says where the state starts, end where it stops', () => {
    const line = '8100 Example Way, Greenbelt, Md 20770';
    const h = readState(line);
    expect(line.slice(h.index, h.end)).toBe('Md');
  });
});

describe('readState: other states, other spellings', () => {
  test.each([
    ['Austin, Tx 78701', 'TX', '78701'], ['Reno nv', 'NV', ''], ['Albany, new york 12207', 'NY', '12207'],
    ['Charleston, West Virginia', 'WV', ''], ['Fargo, North Dakota', 'ND', ''],
    ['Concord, new hampshire', 'NH', ''], ['Providence, Rhode Island 02903', 'RI', '02903'],
    ['Santa Fe, NM', 'NM', ''], ['Columbia, SC 29201', 'SC', '29201'],
    // AP style, with and without the dots AP writes.
    ['Albany, N.Y.', 'NY', ''], ['Trenton, N.J. 08601', 'NJ', '08601'], ['Raleigh, N.C.', 'NC', ''],
    ['Charleston, W.Va.', 'WV', ''], ['Pittsburgh, Penn.', 'PA', ''], ['Pittsburgh, Pa.', 'PA', ''],
    ['Los Angeles, Calif.', 'CA', ''], ['Boston, Mass.', 'MA', ''], ['Seattle, Wash.', 'WA', ''],
    ['Springfield, Ill.', 'IL', ''], ['Miami, Fla. 33101', 'FL', '33101'], ['Dallas, Tex.', 'TX', ''],
    ['Pittsburgh, Penn', 'PA', ''], ['Pittsburgh Penn 15201', 'PA', '15201'],
  ])('%s', (line, code, zip) => {
    expect(ST(line)).toEqual({ code, zip });
  });

  test('the District of Columbia, every way', () => {
    for (const line of ['Washington, DC', 'Washington, D.C.', 'Washington DC', 'Washington, dc', 'Washington, Dc',
      'Washington, District of Columbia', 'washington, district of columbia']) {
      expect(ST(line)).toEqual({ code: 'DC', zip: '' });
    }
    expect(ST('Washington, D.C. 20001')).toEqual({ code: 'DC', zip: '20001' });
    expect(ST('Washington, DC 20001')).toEqual({ code: 'DC', zip: '20001' });
  });

  test('territories read too', () => {
    expect(ST('San Juan, PR 00901')).toEqual({ code: 'PR', zip: '00901' });
    expect(ST('San Juan, Puerto Rico')).toEqual({ code: 'PR', zip: '' });
    expect(ST('Hagatna, GU')).toEqual({ code: 'GU', zip: '' });
    expect(ST('Charlotte Amalie, VI')).toEqual({ code: 'VI', zip: '' });
    expect(ST('Pago Pago, AS')).toEqual({ code: 'AS', zip: '' });
    expect(ST('Saipan, MP')).toEqual({ code: 'MP', zip: '' });
    expect(readState('San Juan, PR').kind).toBe('territory');
    expect(readState('Greenbelt, MD').kind).toBe('state');
  });

  test('the two-word names read whole, not as their last word', () => {
    expect(ST('Hall, New York')).toEqual({ code: 'NY', zip: '' });
    expect(ST('Hall, West Virginia')).toEqual({ code: 'WV', zip: '' });
    expect(ST('Hall, north dakota')).toEqual({ code: 'ND', zip: '' });
    expect(ST('Hall, South   Carolina')).toEqual({ code: 'SC', zip: '' });
  });
});

// The codes that are also English words. Measured against /usr/share/dict (web2)
// on 9/26/2026 plus the title abbreviations "Co.", "Ms.", "Mt." and the
// territories "as" and "vi".
const WORDS = ['IN', 'ME', 'OR', 'OH', 'HI', 'OK', 'ID', 'AL', 'LA', 'MA', 'PA', 'CO', 'DE', 'MI', 'MO', 'MS', 'MT',
  'NE', 'AK', 'AR', 'CA', 'GA', 'UT', 'WA', 'WI', 'WY', 'AS', 'VI'];

describe('readState: a code that is also an English word', () => {
  test.each(WORDS)('%s: uppercase counts, after a comma any case counts, bare lowercase never', (code) => {
    const t = code[0] + code[1].toLowerCase();
    const lower = code.toLowerCase();
    expect(ST(`Hall ${code}`)).toEqual({ code, zip: '' });
    expect(ST(`Hall, ${code}`)).toEqual({ code, zip: '' });
    expect(ST(`Hall, ${t}`)).toEqual({ code, zip: '' });
    expect(ST(`Hall, ${lower}`)).toEqual({ code, zip: '' });
    expect(ST(`Hall, ${t} 46201`)).toEqual({ code, zip: '46201' });
    expect(ST(`Hall ${t}`)).toBeNull();
    expect(ST(`Hall ${lower}`)).toBeNull();
    expect(ST(`Hall ${lower} 46201`)).toBeNull();
  });

  test('the sentences that taught us', () => {
    for (const s of ['Hall in 46201', 'meet me 04101', 'Hall Or 46201', 'Example Hall in', 'Come home hi', 'ok', 'in', 'me']) {
      expect(ST(s)).toBeNull();
    }
  });

  test('the codes that are not words read without a comma', () => {
    for (const [line, code] of [['Greenbelt va', 'VA'], ['Austin Tx', 'TX'], ['Newark nj 07102', 'NJ'], ['Reno NV', 'NV']]) {
      expect(ST(line).code).toBe(code);
    }
  });
});

describe('readState: never a state out of the middle of a street or a town', () => {
  test.each([
    ['Main St in Greenbelt'], ['Oregon Ave'], ['Ohio Dr'], ['Hi-Lo Rd'], ['Me Street'], ['Washington St'],
    ['8100 Maryland Ave'], ['Maryland Ave, Greenbelt'], ['Indiana Ave, Greenbelt'], ['Virginia Beach Blvd'],
    ['Texas Roadhouse, Greenbelt'], ['Hangar Annapolis 21401'], ['12345 Elm St'], ['Lot 12345'], ['Studio 54'],
    ['Dr. Example, M.D.'], ['Example Hall, P.A.'], ['Greenbelt, M.D.'], ['Example Way, Greenbelt'], [''],
    ['Mass transit hall'], ['Wash and fold, Greenbelt'], ['Ore Dock Rd'],
  ])('%s', (line) => {
    expect(readState(line)).toBeNull();
  });

  test('nothing, null, undefined, a number', () => {
    for (const v of [null, undefined, 0, 20770, {}]) expect(readState(v)).toBeNull();
  });

  test('Washington the street is not Washington the state', () => {
    expect(ST('Washington St')).toBeNull();
    expect(ST('Washington')).toEqual({ code: 'WA', zip: '' });         // the whole text is a state name
    expect(ST('Greenbelt, Washington')).toEqual({ code: 'WA', zip: '' });
    expect(ST('Washington, D.C.')).toEqual({ code: 'DC', zip: '' });
  });
});

describe('readState: position', () => {
  test('whole: the entire text is the state and nothing else', () => {
    for (const [t, code] of [['Maryland', 'MD'], ['maryland', 'MD'], ['MD', 'MD'], ['md', 'MD'], ['Md.', 'MD'],
      ['New York', 'NY'], ['west virginia', 'WV'], ['North Dakota', 'ND'], ['District of Columbia', 'DC'],
      ['D.C.', 'DC'], ['Washington', 'WA'], ['Penn.', 'PA'], ['IN', 'IN'], ['  MD  ', 'MD']]) {
      expect(ST(t, { position: 'whole' })).toEqual({ code, zip: '' });
    }
    for (const t of ['Greenbelt, MD', 'Maryland Ave', 'in', 'or', 'Md 20770', 'Washington St', '']) {
      expect(readState(t, { position: 'whole' })).toBeNull();
    }
  });

  test('anywhere: mid-sentence, but only with a ZIP right after it', () => {
    const s = 'BBQ in Annapolis, MD 21401 on July 4';
    expect(readState(s)).toBeNull();
    expect(ST(s, { position: 'anywhere' })).toEqual({ code: 'MD', zip: '21401' });
    expect(ST('Cookout in Greenbelt, Md on July 4', { position: 'anywhere' })).toBeNull();
    expect(ST('Hall in 46201 on July 4', { position: 'anywhere' })).toBeNull();
    expect(ST('Hall, in 46201 on July 4', { position: 'anywhere' })).toEqual({ code: 'IN', zip: '46201' });
  });

  test('pinned to the state a sentence already read, any spelling of it counts', () => {
    expect(ST('in springfield, va 22150', { position: 'anywhere', state: 'VA' })).toEqual({ code: 'VA', zip: '22150' });
    expect(ST('in springfield va 22150 for 40', { position: 'anywhere', state: 'VA' })).toEqual({ code: 'VA', zip: '22150' });
    expect(readState('in Springfield, MD 22150', { position: 'anywhere', state: 'VA' })).toBeNull();
    expect(ST('Hall in 46201 party', { position: 'anywhere', state: 'IN' })).toEqual({ code: 'IN', zip: '46201' });
  });
});

describe('every door reads the state through the one reader', () => {
  test('parseVenueLocation: "City, ST" in any spelling', () => {
    for (const [line, want] of [
      ['Greenbelt, Md.', { city: 'Greenbelt', state: 'MD' }], ['Greenbelt, md', { city: 'Greenbelt', state: 'MD' }],
      ['Greenbelt, maryland', { city: 'Greenbelt', state: 'MD' }], ['Washington, D.C.', { city: 'Washington', state: 'DC' }],
      ['Pittsburgh, Penn.', { city: 'Pittsburgh', state: 'PA' }], ['Indianapolis, in', { city: 'Indianapolis', state: 'IN' }],
      ['Albany, N.Y.', { city: 'Albany', state: 'NY' }], ['San Juan, PR', { city: 'San Juan', state: 'PR' }],
      ['Charleston, West Virginia', { city: 'Charleston', state: 'WV' }],
    ]) {
      expect(parseVenueLocation(line)).toEqual(want);
    }
    for (const line of ['Greenbelt', 'Greenbelt, Maryland Ave', 'Greenbelt, M.D.', 'Hall in Indiana', 'Greenbelt, Northern Virginia']) {
      expect(parseVenueLocation(line)).toBeNull();
    }
  });

  test('a typed address with no ZIP still says its town and state', () => {
    for (const line of ['8100 Example Way, Greenbelt, Md', '8100 Example Way, Greenbelt, Md.', '8100 Example Way, Greenbelt, md', '8100 Example Way, Greenbelt, maryland']) {
      expect(typedAddressFields(line)).toMatchObject({ venueState: 'MD', venueCity: 'Greenbelt' });
    }
    expect(typedAddressFields('8100 Example Way, Greenbelt Md 20770')).toMatchObject({ venueZip: '20770', venueState: 'MD', venueCity: 'Greenbelt' });
    expect(typedPlaceEdit({}, 'Example Hall, 8100 Example Way, Greenbelt, Md. 20770').patch).toMatchObject({ venueZip: '20770', venueState: 'MD' });
    expect(typedAddressFields('8100 Example Way, Greenbelt')).toEqual({ venueAddress: '8100 Example Way, Greenbelt' });
  });

  test('a lookup row names its state with or without the ISO code', () => {
    const row = (a) => nominatimToSuggestion({ address: { city: 'Greenbelt', postcode: '20770', ...a } }).stateCode;
    expect(row({ 'ISO3166-2-lvl4': 'US-MD' })).toBe('MD');
    expect(row({ state: 'Maryland' })).toBe('MD');
    expect(row({ state: 'maryland' })).toBe('MD');
    expect(row({ state: 'Md.' })).toBe('MD');
    expect(row({ state: 'District of Columbia' })).toBe('DC');
    expect(row({ state: 'Puerto Rico' })).toBe('PR');
    expect(row({ state: 'Ontario' })).toBe('');
    expect(row({})).toBe('');
  });

  test('the state an event already holds, as a code', () => {
    expect(knownStateCode({ venueState: 'md' })).toBe('MD');
    expect(knownStateCode({ venueState: 'MD' })).toBe('MD');
    expect(knownStateCode({ venueState: 'XX' })).toBe('');
    expect(knownStateCode({})).toBe('');
  });

  test('US_STATES is the table\'s own codes: 50 states and DC, no territories', () => {
    expect(US_STATES).toHaveLength(51);
    expect(US_STATES).toContain('DC');
    expect(US_STATES).not.toContain('PR');
  });
});

// ONE TABLE, PROVED BY SCANNING THE SOURCE. A second state table is how the
// last six readers drifted apart. cityText.js may spell the states out; no
// other runtime file under src may. (The backend twin is pinned by the outward
// lines fixture, not by this scan.)
describe('one table', () => {
  const ROOTS = [path.join(__dirname, '..', '..')];
  const walk = (dir, out = []) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) { if (!/__tests__|node_modules|^data$/.test(f.name)) walk(p, out); }
      else if (/\.(js|jsx|mjs)$/.test(f.name) && !/\.test\./.test(f.name)) out.push(p);
    }
    return out;
  };
  const TABLE = /['"]AL['"]\s*,\s*['"]AK['"]\s*,\s*['"]AZ['"]|\balabama['"]?\s*:\s*['"]AL['"]/;

  test('no runtime file but cityText keeps a list of the states', () => {
    const offenders = ROOTS.flatMap((r) => walk(r)).filter((p) => TABLE.test(fs.readFileSync(p, 'utf8')))
      .map((p) => path.relative(path.join(__dirname, '..', '..', '..'), p))
      .filter((p) => !p.endsWith(path.join('src', 'lib', 'cityText.js')));
    expect(offenders).toEqual([]);
  });

  test('the stoplist of codes that are words is not kept twice', () => {
    const offenders = ROOTS.flatMap((r) => walk(r))
      .filter((p) => /\(\?:in\|me\|or\|oh\|hi\|ok\|id\)|_ST_IS_ALSO_A_WORD\s*=\s*new Set/.test(fs.readFileSync(p, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
