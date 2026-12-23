// ─── THE INVITE CARD IS THE EDITOR (depth look, ?neu=1; canvas IV0 to IV7) ───
// vitest (was node:test, which the known-red gate reported as "did not load"; the gate now sees every test), reads source. Pins: the look count is
// whatever inviteLooks supplies, missing optional fields are sockets on the card,
// one lit "Looks right" key, the Next step's two states, and the plain path kept.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const rd = (...p) => fs.readFileSync(path.join(here, '..', '..', ...p), 'utf8');
const NEU = rd('hostv2', 'src', 'NeuInviteDesign.jsx');
const SOCK = rd('hostv2', 'src', 'inviteSockets.js');
const INV = rd('hostv2', 'src', 'InviteV2.jsx');
const SOCKS = rd('hostv2', 'src', 'InviteSockets.jsx');   // the sockets render in their own module, loaded on demand (the invite path stays light)
const STEP = rd('hostv2', 'src', 'NeuInviteStep.jsx');
const SHELL = rd('hostv2', 'src', 'HostShellV2.jsx');
const PAGE = rd('src', 'guestsKit', 'InviteDesignPage.jsx');
const CSS = rd('hostv2', 'src', 'neu-invite.css');
const NEUCSS = rd('hostv2', 'src', 'neu.css');

test('the number of looks is whatever inviteLooks supplies', () => {
  assert.match(NEU, /inviteLooks\(/);
  assert.match(NEU, /const n = looks\.length;/);
  assert.match(NEU, /' of ' \+ n \+ ' looks|of \$\{n\} looks|\+ n \+ ' looks/);
  assert.match(NEU, /See all ' ?\+ ?n|See all \{n\}|See all \$\{n\}/);
  assert.doesNotMatch(NEU.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''), /\b16 looks\b|See all 16/);
});

test('a missing optional field is a dashed socket on the card, and a set one is not', () => {
  assert.match(SOCK, /Replies by \+/);
  assert.match(SOCK, /\+ How guests reach you/);
  assert.match(SOCK, /\+ Hosted by/);
  assert.match(SOCK, /!event\.rsvpDeadline|!ev\.rsvpDeadline|rsvpDeadline/);
  assert.match(SOCKS, /inviteSockets\(/);
  assert.match(SOCKS, /data-edit-sockets/);
  assert.match(INV, /lazy\(\(\) => import\('\.\/InviteSockets\.jsx'\)\)/);
  assert.match(INV, /<InviteSockets event=\{event\} \/>/);
  assert.match(CSS, /\.neu-inv-sock\{[^}]*dashed/);
});

test('inviteSockets answers from the event alone', async () => {
  // the module reaches lib through the @app alias, which node does not have; inviteGaps (tested on its own) is stood in for by what it says of this event
  const tmp = path.join(os.tmpdir(), 'inviteSockets.' + process.pid + '.mjs');
  fs.writeFileSync(tmp, SOCK.replace(/import \{ inviteGaps \} from '@app\/lib\/inviteGaps';/, "const inviteGaps = (e) => [!e.date && 'date', !e.time && 'time', !e.venue && 'place'].filter(Boolean);"));
  const { inviteSockets } = await import(tmp);
  fs.rmSync(tmp, { force: true });
  const bare = inviteSockets({ name: 'x', date: '2027-01-22', time: '6pm', venue: 'Hall' }).map((s) => s.label);
  assert.ok(bare.includes('Replies by +'));
  assert.ok(bare.includes('+ How guests reach you'));
  assert.ok(bare.includes('+ Hosted by'));
  const full = inviteSockets({ name: 'x', date: '2027-01-22', time: '6pm', venue: 'Hall', rsvpDeadline: '2027-01-12', hostContact: 'a@b.co', hostName: 'Margaret' }).map((s) => s.label);
  assert.ok(!full.includes('Replies by +'));
  assert.ok(!full.includes('+ How guests reach you'));
  assert.ok(!full.includes('+ Hosted by'));
});

test('there is one lit key, "Looks right", and it records the answer', () => {
  assert.match(NEU, /className="primary neu-iv-key" data-looks-right/);
  assert.match(NEU, />Looks right</);
  assert.match(NEU, /inviteLooksRightAt/);
  assert.equal((NEU.match(/className="primary /g) || []).length, 1);
});

test('the Next step is made-for-you, then looks-right with a hold to send', () => {
  assert.match(STEP, /Your invite · made for you/);
  assert.match(STEP, /Does it look right\?/);
  assert.match(STEP, /Your invite · looks right/);
  assert.match(STEP, /Send it to/);
  assert.match(STEP, /<HoldToSend className="neu-ivstep-send"/);
  assert.match(STEP, /Change the card/);
  assert.match(SHELL, /<NeuInviteStep /);
  assert.match(SHELL, /open: 'send'/);
});

test('the plain path is untouched: off the flag the original page renders', () => {
  assert.match(PAGE, /host\.neuInvite/);
  assert.match(PAGE, /PlainInviteDesignPage/);
  assert.match(NEUCSS, /@import '\.\/neu-invite\.css';/);
});

test('the new css stays in the depth look and carries no colour literals', () => {
  const sels = CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((b) => b.split('{')[0]).join(',').split(',').map((s) => s.trim()).filter((s) => s && !s.startsWith('@') && !/^[\d.]+%$|^(from|to)$/.test(s));
  for (const s of sels) assert.match(s, /^\[data-neu\]|^\.neu-/, s);
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  assert.doesNotMatch(CSS, /:is\(/);
});
