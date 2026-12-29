// CALLS (canvas CL0-CL5) AND YOUR CHECKLIST (canvas CK1-CK6) IN THE DEPTH LOOK (?neu=1, 12/10/2026).
// Calls: the answer is keys (our pick lit), the calls are a row of keys (the one in front lit, decided ones pressed
// with a green light). Checklist: the phases are keys with their light and "N late · M more", the open phase's steps
// are rows with a light each, the step up next is lit. The late logic (phase `late`, data-late on a step) is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

test('calls: behind the flag only, the radio list steps aside for keys', () => {
  const page = read('CallsPartPage.jsx');
  assert.match(page, /const neu = neuIsOn\(\);/);
  assert.match(page, /neu \? \(<>\s*\{neuCard\}/);
  // the non-neu page still builds the ChoiceQuestion card and the "Also open" list
  assert.match(page, /<ChoiceQuestion/);
  assert.match(page, /Also open/);
  // a decided call or a picked call is the page's action: no second lit key
  assert.match(page, /action: leadRow \|\| selRow \? null : path\.action/);
});

test('calls: answers are keys, our pick is chosen, the open calls are rows with lights', () => {
  const k = read('NeuCalls.jsx');
  assert.match(k, /neu-key neu-calls-ans/);
  assert.match(k, /neu-key neu-calls-row/);
  assert.match(k, /data-our-pick/);
  assert.match(k, /r\.status === 'overdue' \? 'is-late'/); // overdue = the amber "!" (owner 12/29: late is its own state)
  assert.match(k, /a\.decide\(nd, v\)/);                    // the page's own settle, from the lit key only
  assert.match(k, /Every call is made\./);
  assert.match(k, /costly to change/);
  assert.match(k, /lateWords\(/);
  assert.doesNotMatch(k, /neu-calls-chip/);
  // foundation facts (date, venue, headcount) are not calls
  assert.match(k, /import \{ isCall \} from .@app\/lib\/partPaths.;/);
});

test('checklist: phases are keys with their light and count, steps carry data-late', () => {
  const k = read('NeuChecklist.jsx');
  assert.match(k, /neu-key neu-ck-phase/);
  assert.match(k, /p\.late > 0 \? 'is-late'/);
  assert.match(k, /data-late=\{p\.late > 0 \? '' : undefined\}/);
  assert.match(k, /data-late=\{r\.late \? '' : undefined\}/);
  assert.match(k, /isNext \? 'is-now'/);
  assert.match(k, /\{st\.val\}/);                          // "N late · M more" comes from the path's own value
  const page = read('ChecklistPartPage.jsx');
  assert.match(page, /const isLate = \(r\) => isOpen\(r\.t\) && typeof r\.dueIn === 'number' && r\.dueIn < 0 && taskWasReachable/);
  assert.match(page, /p\.late \+ ' late'/);                // the path's own wording is unchanged
  assert.match(page, /pathInline=\{!neu\}/);               // the old one-list path stays off the flag
});

test('the css is scoped, tokened and loaded', () => {
  const css = read('neu-calls-ck.css');
  const bad = css.split('\n').filter((l) => /^[^\s@/*}]/.test(l) && !/^\[data-neu\]|^\.neu-/.test(l));
  assert.deepEqual(bad, []);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|:is\(/);
  assert.match(read('neu.css'), /@import '\.\/neu-calls-ck\.css';/);
});
