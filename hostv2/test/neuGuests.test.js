// The Guests part page in the depth look (?neu=1; canvas GI, GA): pins that the new layer is
// reached only through the kit host (so the page without the flag is untouched), that it reads
// the plan through the shared builders, and that its stylesheet obeys the depth look's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, '..', '..', p), 'utf8');
const css = read('hostv2/src/neu-guests.css');
const page = read('src/guestsKit/GuestsPage.jsx');
const kit = read('hostv2/src/GuestsKitV2.jsx');
const body = read('hostv2/src/NeuGuests.jsx');

test('the depth look reaches the page only through the kit host, behind the flag', () => {
  assert.match(kit, /\.\.\.\(neu \? \{ neuInvite: NeuInviteDesign, neuGuests: NeuGuestsBody \} : null\)/);
  assert.match(page, /const NeuBody = host && host\.neuGuests && !tablet \? host\.neuGuests : null;/);
  assert.doesNotMatch(page, /from '.*NeuGuests/);
});

test('every old body block is skipped when the depth look draws the page', () => {
  for (const marker of ['{!NeuBody && head &&', '{!NeuBody && qs.length > 0 &&', '{!NeuBody && !qs.length && <><h3 className="sh">Your guests, start to finish</h3>', '{!NeuBody && named > 0 && byName && !qs.length && trackReplies && <Headcount']) {
    assert.ok(page.includes(marker), marker);
  }
});

test('the body reads and writes the plan through the shared builders, and invents nothing', () => {
  for (const fn of ['modeEdit', 'plusOneEdit', 'kidsEdit', 'replyByEdit', 'households', 'rsvpState', 'proposeReplyBy']) assert.match(body, new RegExp(fn));
  assert.doesNotMatch(body, /Math\.random|faker/);
});

test('the stylesheet: every selector starts with [data-neu], no :is(), no colour literals', () => {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
  for (const sel of rules.flatMap((r) => r.split(','))) assert.match(sel.trim(), /^\[data-neu\]/, sel);
  assert.doesNotMatch(css, /:is\(/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
});

test('the invite and sending code is not touched by this layer', () => {
  for (const f of ['hostv2/src/NeuGuests.jsx', 'hostv2/src/neu-guests.css']) assert.doesNotMatch(read(f), /SendSheet|HoldToSend|InviteV2|NeuInviteStep/);
});
