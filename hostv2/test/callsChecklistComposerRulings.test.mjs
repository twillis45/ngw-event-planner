// THE FOUR 12/17/2026 RULINGS ON CALLS, THE CHECKLIST AND THE UPDATES COMPOSER, as a source ratchet (owner: "go with your recommendations on all four",
// Calls/Checklist/Guests audit C1, C3, K1, G3). The renders are measured in e2e/callsChecklistComposerRulings.spec.mjs; this is the cheap guard that
// fails the moment a second copy is drawn or the composer opens by itself again.
import { it as test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// code only: a comment that names a thing is not a place that draws it
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

test('C1: Calls draws each call once: the card for the one in front of you, one row for every open call, no key strip (option C, 12/17/2026)', () => {
  const k = code('hostv2/src/NeuCalls.jsx');
  expect(k, 'the old key strip is gone').not.toMatch(/<Chips\b|neu-calls-chip/);
  expect((k.match(/<OpenCalls\b/g) || []).length, 'the list is drawn once').toBe(1);
  expect((k.match(/<CallCard\b/g) || []).length, 'the card is drawn once').toBe(1);
});

test('C3: Calls shows its Start to finish through the same NeuStartToFinish every section uses', () => {
  const p = code('hostv2/src/CallsPartPage.jsx');
  expect(p).toMatch(/import \{ NeuStartToFinish \} from '\.\/NeuVpParts\.jsx'/);
  expect(p).toMatch(/<NeuStartToFinish steps=\{path\.steps\} tap=\{tap\} heading="Your calls, start to finish" \/>/);
  expect((p.match(/<NeuStartToFinish\b/g) || []).length, 'built once').toBe(1);
  // and drawn by the page's own plates, once: the single page and the right plate, never both at once
  const n = code('hostv2/src/NeuCalls.jsx');
  expect((n.match(/\n\s*\{finish\}/g) || []).length, 'under the list of open calls, once').toBe(1);
  // no second component of its own for it
  expect(code('hostv2/src/NeuCalls.jsx')).not.toMatch(/start to finish/i);
  // and the row it duplicated stands down in the depth look: "Comes up closer to the date" is a step of the well
  const neuBranch = p.slice(p.indexOf('const after = neu ?'), p.indexOf(') : (<>'));
  expect(neuBranch, 'the page itself does not draw it a second time').not.toMatch(/NeuStartToFinish/);
  expect(neuBranch).not.toMatch(/Comes up closer to the date/);
});

test('K1: the checklist plates say the count once and do not repeat the steps', () => {
  const c = code('hostv2/src/NeuChecklist.jsx');
  expect((c.match(/figure=\{prog\.done \+ ' of ' \+ prog\.total\}/g) || []).length, 'one plate carries the count').toBe(1);
  expect(c, 'no "the three after it" list beside the phases').not.toMatch(/data-ck-then/);
  expect(c).not.toMatch(/\.slice\(0, 3\)/);
  expect(c).not.toMatch(/neu-bx-rows/);
});

test('G3: the updates composer opens on a key, keeps a typed draft, and posting is the same call', () => {
  const u = code('src/guestsKit/UpdatesPage.jsx');
  expect(u, 'it starts closed').toMatch(/useState\(false\);\s*const composeRef/);
  expect(u).toMatch(/data-update-open/);
  expect(u).toMatch(/Write an update/);
  expect(u, 'typed words keep it open').toMatch(/const shown = open \|\| !!news\.trim\(\) \|\| \(!!draft\.trim\(\) && draft !== fromPlan\);/);
  // closed state does not draw the field, the kinds or Post
  const closed = u.slice(u.indexOf('canPost && !shown ?'), u.indexOf(') : canPost ? (<>'));
  expect(closed).not.toMatch(/textarea|data-update-post|data-update-kind|data-update-copy/);
  // the one send path is untouched: the same u.post, the same held flag, the same Hold key
  expect(u).toMatch(/u\.post\(text, \{ held: held === true \}\)/);
  expect(u).toMatch(/onSend=\{\(\) => post\(true\)\}/);
  expect((u.match(/u\.post\(/g) || []).length, 'no new send path').toBe(1);
});
