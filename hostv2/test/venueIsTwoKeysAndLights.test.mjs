// The Venue part page in the depth look (?neu=1; canvas VN1-VN7, HO1): pins that it is reached only behind the flag,
// that "Where is it?" is two keys written through the app's own confirmVenue, that the steps and the place checks are
// rows with lights, that booking goes to Hiring (not a new flow), and that the stylesheet obeys the depth look's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, '..', '..', p), 'utf8');
const page = read('hostv2/src/NeuVenuePage.jsx');
const kit = read('hostv2/src/PartsKitV2.jsx');
const css = read('hostv2/src/neu-venue.css');
const neuCss = read('hostv2/src/neu.css');

test('the page without ?neu=1 is untouched: the new page is reached only through neuIsOn()', () => {
  assert.match(kit, /if \(neuIsOn\(\)\) return <NeuVenuePage /);
  assert.match(neuCss, /@import '\.\/neu-venue\.css';/);
});

test('Where is it? is two keys, A private home and A venue, each writing confirmVenue', () => {
  assert.match(page, /\{ k: 'home', t: 'A private home' \}, \{ k: 'venue', t: 'A venue' \}/);
  assert.match(page, /confirmVenue\(event, \{ kind: k \}\)/);
  assert.match(page, /aria-pressed=\{on === x\.k\}/);
});

test('the name and address go through the shell capture; booking opens Hiring; nothing is invented', () => {
  assert.match(page, /\{a\.capture\}/);
  assert.match(page, /onKey=\{a\.vendors\}/);
  assert.match(page, /go=\{\{ unpark/);
  assert.doesNotMatch(page, /Math\.random|faker|lorem/i);
});

test('the steps and the place checks are rows with lights', () => {
  assert.match(page, /NeuDateRows rows=\{\[\.\.\.stepRows, stayRow\]\}/);
  assert.match(page, /st: 'open', t: x, sub: 'To check', go: \(\) => go\(\(keys \|\| \[\]\)\[i\]\)/);
  assert.match(page, /neu-light/);
});

test('the hand-over card is Venue\'s done state, shown only when every step is done', () => {
  assert.match(page, /vDone \? <DoneCard copy=\{vDone\} part="venue" onBack=\{onBack\} \/>/);
  assert.match(page, /!vDone && cur === 'space'/);
});

test('the stylesheet obeys the depth look: scoped selectors, tokens only, no :is(), no colour literals', () => {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(body, /:is\(/);
  assert.doesNotMatch(body, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(body, /\brgba?\(/);
  for (const m of body.matchAll(/(^|\})\s*([^{}@]+)\{/g)) {
    for (const sel of m[2].split(',').map((x) => x.trim()).filter(Boolean)) assert.ok(/^(\[data-neu\]|@)/.test(sel) || sel === 'to' || sel === 'from', sel);
  }
});
