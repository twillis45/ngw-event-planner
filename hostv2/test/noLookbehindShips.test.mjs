// Safari below 16.4 cannot parse a regex lookbehind: a literal stops its whole file from loading, and a string one throws where
// it is built. Either way the page is blank. So nothing under hostv2/src or src/ carries one, and each rewritten pattern matches
// what the lookbehind one matched. src/App.js (frozen CRA shell) is scanned too: it is in the root page's bundle, which also answers
// ?vendor, ?rsvp, ?portal and ?intake there. Not scanned: tests, which run in Node.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { dietTagsFor, personNeeds } from '../../src/lib/dietRows.js';
import { MANY_PEOPLE } from '../../src/lib/guestMerge.js';
import { readIntlDestination } from '../../src/lib/intlDestination.js';
import { parseSmartEventText } from '../../src/lib/smartParseEvent.js';
import { oneLine } from '../src/NeuMenuCalls.jsx';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LOOKBEHIND = /\(\?<[=!]/;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory()
  ? (/^(__tests__|__mocks__|node_modules)$/.test(e.name) ? [] : walk(path.join(dir, e.name)))
  : [path.join(dir, e.name)]));
const shipped = () => [...walk(path.join(REPO, 'hostv2/src')), ...walk(path.join(REPO, 'hostv2/public')), ...walk(path.join(REPO, 'src')),
  path.join(REPO, 'hostv2/index.html')]
  .filter((f) => /\.(m?js|jsx|ts|tsx|html)$/.test(f) && !/\.(test|spec)\./.test(f));

// Every string of one to three of these words, joined by each separator.
const combos = (words, seps = [' ', '-', ', ', '']) => {
  const out = [...words];
  for (const a of words) for (const s of seps) for (const b of words) {
    out.push(a + s + b);
    for (const c of words) out.push(a + s + b + ' ' + c);
  }
  return out;
};

describe('no lookbehind ships', () => {
  it('no file under hostv2/src, hostv2/public or src carries one', () => {
    const files = shipped();
    expect(files.length).toBeGreaterThan(200);
    const bad = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n')
      .flatMap((l, i) => (LOOKBEHIND.test(l) ? [path.relative(REPO, f) + ':' + (i + 1)] : [])));
    expect(bad).toEqual([]);
  });
});

describe('the rewritten patterns match what the lookbehind ones did', () => {
  it('fish is not read out of "shell fish"', () => {
    const old = /(?<!shell[- ])\bfish\b/i;
    for (const s of combos(['fish', 'shell', 'Shell', 'eshell', 'shellfish', 'fishy', 'no'])) {
      expect([s, dietTagsFor(s).includes('Fish allergy') && s.toLowerCase() !== 'fish']).toEqual([s, old.test(s) && s.toLowerCase() !== 'fish']);
    }
  });

  it('a reply naming fish, shellfish or a diet word is consumed the same', () => {
    const open = (needs) => personNeeds({ needs })[0].otherAllergies;
    for (const needs of ['fish', 'shell fish', 'shell-fish allergy', 'fish and shellfish', 'fish, fish', 'vegan vegan', 'vegan/halal',
      'peanut peanuts', 'no alcohol, kosher']) expect([needs, open(needs)]).toEqual([needs, []]);
    for (const needs of ['xvegan allergy', 'veganx allergy', 'fishfish allergy']) expect([needs, open(needs).length]).toEqual([needs, 1]);
  });

  it('a row that names more than one person', () => {
    const old = /[&+/]|,(?!\s*[js]r\b)|(?<!\p{L})(and|plus|with|family)(?!\p{L})/iu;
    for (const s of combos(['and', 'Andy', 'Sandy', 'plus', 'with', 'family', 'Zoë', '&', 'jr', '2', '.'])) {
      expect([s, MANY_PEOPLE.test(s)]).toEqual([s, old.test(s)]);
    }
  });

  it('a city and country, with "New" near the comma', () => {
    for (const [text, want] of [
      ['trip to cancun, mexico for 2', { city: 'Cancun', country: 'Mexico' }],
      ['dinner in auckland, new zealand', { city: 'Auckland', country: 'New Zealand' }],
      ['trip to albuquerque, new mexico', null],
      ['party in santa fe,new mexico', null],
      ['trip to new, mexico', { city: 'New', country: 'Mexico' }],
    ]) expect([text, readIntlDestination(text)]).toEqual([text, want]);
  });

  it('a number tied to "budget" never ends in a comma', () => {
    for (const [text, want] of [
      ['deposit $500, $3000 budget', 3000],
      ['deposit $500, $3,000 budget', 3000],
      ['deposit $500, $2.5k budget', 2500],
      ['deposit $500, 3,000 budget', 3000],
      ['$40 cake, $3000, budget', 40],
      ['dinner for 20, 1500 budget', 1500],
    ]) expect([text, parseSmartEventText(text).budget]).toEqual([text, want]);
  });

  it('the CRA briefing shows the first two sentences', () => {
    // App.js exports nothing for this, so the shipped expression itself is read off its line and run.
    const line = fs.readFileSync(path.join(REPO, 'src/App.js'), 'utf8').split('\n').find((l) => l.includes("label: 'What this is'"));
    const shownOf = new Function('about', 'return ' + line.match(/text: (.*?) \}\);/)[1]);
    for (const summary of combos(['a', '.', '!', '?', '2.5', ' ', '\n'], [' ', '  ', '', '. '])) {
      expect([summary, shownOf({ summary })]).toEqual([summary, summary.split(/(?<=[.!?])\s/).slice(0, 2).join(' ')]);
    }
  });

  it('a reason is cut at its first sentence', () => {
    for (const s of combos(['a', '.', '!', '?', '2.5', ' ', '\n'], [' ', '', '. '])) {
      const first = s.split(/(?<=[.!?])\s/)[0];
      if (first.length <= 100) expect([s, oneLine(s)]).toEqual([s, first]);
    }
  });
});
