// ─── A PLAN PART HAS ONE NAME, AND EVERY SURFACE ASKS FOR IT WITH THE EVENT (owner 12/17/2026, P2-3) ───
// A part's name was areaLabelFor(id, ev) inside HostShellV2: about 19 calls passed the event and 4 did not, so on a trip or a plan
// for two a surface that forgot the event could say the generic name while its neighbor said the trip's or the pair's. It is now
// partTitle(event, key) in src/partTitle.js, the event first so a call cannot leave it out. Source-level ratchet, so a one-argument
// name call cannot come back; test/singleSourceRatchets.test.mjs keeps the second map from coming back.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { partTitle } from '../src/partTitle.js';

const SRC = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(SRC).filter((f) => /\.(jsx?|mjs)$/.test(f));
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// The arguments of each call to `name(`, splitting on top-level commas only.
const callsOf = (text, name) => {
  const out = [];
  const re = new RegExp('(?<![\\w.$])' + name + '\\(', 'g');
  let m;
  while ((m = re.exec(text))) {
    let depth = 1, i = re.lastIndex, args = 1, empty = true;
    for (; i < text.length && depth > 0; i++) {
      const c = text[i];
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) depth--;
      else if (c === ',' && depth === 1) args++;
      if (depth > 0 && !/\s/.test(c)) empty = false;
    }
    out.push({ args: empty ? 0 : args, text: text.slice(m.index, i) });
  }
  return out;
};

const TRIP = { id: 't', type: 'Group Trip' };
const PAIR = { id: 'p', type: 'Couples Trip' };
const PARTY = { id: 'b', type: 'Birthday Party' };

describe('partTitle(event, key): one name per part', () => {
  it('a trip names the parts its doors name, a plan for two says "you", a party keeps the generic names', () => {
    expect(partTitle(TRIP, 'location')).toBe('Where you’re going');
    expect(partTitle(TRIP, 'headcount')).toBe('Who’s going');
    expect(partTitle(PARTY, 'location')).toBe('Where it happens');
    expect(partTitle(PARTY, 'headcount')).toBe('Guests');
    expect(partTitle(PAIR, 'lodging')).toBe('Where you are staying');
    expect(partTitle(PARTY, 'lodging')).toBe('Where everyone stays');
  });
  it('an id with no entry reads as words, never as an empty cell; a missing key reads "Area"', () => {
    expect(partTitle(PARTY, 'wine')).toBe('Wine');
    expect(partTitle(PARTY, null)).toBe('Area');
  });
});

describe('no surface can name a part without the event', () => {
  it('(premise) the scan found the shell and calls to read', () => {
    expect(files).toContain('HostShellV2.jsx');
    const n = files.reduce((a, f) => a + callsOf(strip(fs.readFileSync(path.join(SRC, f), 'utf8')), 'partTitle').length, 0);
    expect(n).toBeGreaterThanOrEqual(15);
  });
  it('areaLabelFor is gone: the one-argument form that let a call leave the event out has no name left to call', () => {
    const left = files.filter((f) => /\bareaLabelFor\b/.test(strip(fs.readFileSync(path.join(SRC, f), 'utf8'))));
    expect(left).toEqual([]);
  });
  it('every partTitle call in hostv2/src passes both the event and the key', () => {
    const bad = [];
    for (const f of files) {
      if (f === 'partTitle.js' || f === 'PartsKitV2.jsx') continue; // PartsKitV2 has its own pageTitle(page, ev): a page's title, another key space
      for (const c of callsOf(strip(fs.readFileSync(path.join(SRC, f), 'utf8')), 'partTitle')) if (c.args !== 2) bad.push(f + ': ' + c.text.slice(0, 80));
    }
    expect(bad).toEqual([]);
  });
  it('the name table lives in partTitle.js only: no second copy in the shell', () => {
    const shell = strip(fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8'));
    expect(shell).not.toMatch(/venueaddress\s*:/);
    expect(shell).not.toMatch(/(?:String\()?(?:id|key)\)?\.charAt\(0\)\.toUpperCase\(\)/);
    expect(strip(fs.readFileSync(path.join(SRC, 'partTitle.js'), 'utf8'))).toMatch(/venueaddress\s*:/);
  });
});
