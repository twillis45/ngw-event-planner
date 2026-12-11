// ─── SEATS ARE ROUND TABLES AND TOKENS (canvas SE1-SE2, SE6; Who sits where, ?neu=1) ──
// Behind the depth look the page draws each table as a carved circle with a seat token around it, the guests
// still without a seat as a tray of the Guests room's own tokens, and the table count as − / + keys. Tables stay a
// COUNT, only rsvp 'Yes' guests seat, and a table's seats are drawn only where the app has a number for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = (f) => fs.readFileSync(path.join(here, '..', 'src', f), 'utf8');
const SEATS = src('NeuSeats.jsx');
const PAGE = src('SeatingPartPage.jsx');
const SHELL = src('HostShellV2.jsx');
const CSS = src('neu-seats.css');
const GUESTS = src('NeuGuests.jsx');

test('the tokens are the Guests room\'s own, not a copy', () => {
  assert.match(GUESTS, /export function Token\(/);
  assert.match(GUESTS, /export const initials =/);
  assert.match(SEATS, /import \{ Token, initials, tokLabel, firstOf \} from '\.\/NeuGuests\.jsx'/);
  assert.doesNotMatch(SEATS, /const initials =/);
});

test('the page draws it only behind the flag; the old stepper and rows stay off the flag', () => {
  assert.match(PAGE, /neuIsOn\(\) \? <NeuSeats /);
  assert.match(PAGE, /One table fewer/);
});

test('seating and moving use the shell\'s own writes (the sheet\'s seat / unseat)', () => {
  assert.match(SHELL, /seatGuest: \(id, num\) => \{[^}]*seatGuestAt\(g, t\)/);
  assert.match(SHELL, /unseatGuest: \(id\) => \{[^}]*unseatGuest\(g\)/);
  assert.match(SEATS, /a\.seatGuest\(pick\.id, tb\.number\)/);
  assert.match(SEATS, /a\.stepTables\(-1\)/);
  assert.match(SEATS, /a\.stepTables\(\+1\)/);
});

test('only confirmed guests are drawn, and no table capacity is invented', () => {
  assert.match(SEATS, /sp\.confirmed/);
  assert.match(SEATS, /sp\.unassigned/);
  assert.match(SEATS, /tb\.seats != null/);
  assert.doesNotMatch(SEATS, /seats\s*[:=]\s*\d/);
  assert.match(SEATS, /tb\.seats != null \? Math\.max\(slots, 1\) : Math\.max\(slots, SPACING\)/);
});

test('every selector is scoped, no colour literals, tap targets at least 44px', () => {
  for (const line of CSS.split('\n').filter((l) => /^\S.*\{/.test(l) && !l.startsWith('/*'))) {
    assert.ok(line.startsWith('[data-neu]'), line.slice(0, 60));
  }
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(CSS, /:is\(/);
  assert.match(CSS, /\.neu-s-nkey\{ width:48px; height:48px;/);
  assert.match(CSS, /\.neu-s-slot \.neu-g-tok::before\{ content:''; position:absolute; inset:-5px; \}/);
});
