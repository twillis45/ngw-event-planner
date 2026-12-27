// Owner, 12/26/2026: Next step's "3 late" counted two vendor promises and opened
// the checklist, which holds neither. A late row that is not a step or a call
// opens the Calendar, the one list that holds every late row.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { PROOF_KEY_LABEL } from '../../src/lib/vendorAccountability/derive.js';
import { lateOpens, soleLate, lateWords, lateHeroLine, lateKeyWords, stepsHeroLine } from '../src/neuMode.js';

const row = (kind) => ({ kind, date: '2026-12-01', done: false, overdue: true });

describe('where the late count opens', () => {
  it('a vendor promise or a money row late: the Calendar', () => {
    expect(lateOpens([row('vendor')], '2026-12-26')).toBe('calendar');
    expect(lateOpens([row('task'), row('money')], '2026-12-26')).toBe('calendar');
  });
  // Owner, 12/26/2026: only steps go to the checklist, only calls to Calls to make; a mix is on neither page, so the Calendar.
  it('steps alone: the checklist; calls alone: Calls to make; steps and calls: the Calendar', () => {
    expect(lateOpens([row('task'), row('task')], '2026-12-26')).toBe('tasks');
    expect(lateOpens([row('task'), row('call')], '2026-12-26')).toBe('calendar');
    expect(lateOpens([row('call')], '2026-12-26')).toBe('decisions');
    expect(lateOpens([], '2026-12-26')).toBe('tasks');
  });
});

// hostv2 and lib only: the legacy screens (src/App.js, frozen; src/plan/VendorPlanningWorkspace.jsx) keep their own writes.
describe('a promise marked done has one writer', () => {
  it('nothing in hostv2 or lib writes promiseEvidence but lib/vendorAccountability/derive', () => {
    const walk = (d) => readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      if (statSync(p).isDirectory()) return n === '__tests__' ? [] : walk(p);
      return /\.(js|jsx)$/.test(n) ? [p] : [];
    });
    const root = resolve(__dirname, '..', '..');
    const writers = [...walk(join(root, 'hostv2', 'src')), ...walk(join(root, 'src', 'lib'))]
      .filter((f) => /promiseEvidence\s*:/.test(readFileSync(f, 'utf8')))
      .map((f) => relative(root, f));
    expect(writers).toEqual(['src/lib/vendorAccountability/derive.js']);
  });
});

// ONE SOURCE FOR THE KEY'S LABEL (owner, 12/27/2026): the button and the line that names it read PROOF_KEY_LABEL.
describe('“Mark proof on file” is typed once', () => {
  it('only derive.js holds the words in hostv2/src and src/lib', () => {
    const walk = (d) => readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      if (statSync(p).isDirectory()) return n === '__tests__' ? [] : walk(p);
      return /\.(js|jsx|mjs|json)$/.test(n) ? [p] : [];
    });
    const root = resolve(__dirname, '..', '..');
    const typed = [...walk(join(root, 'hostv2', 'src')), ...walk(join(root, 'src', 'lib'))].flatMap((f) => readFileSync(f, 'utf8').split('\n')
      .filter((l) => l.includes(PROOF_KEY_LABEL) && !/^\s*(\/\/|\*|\/\*)/.test(l))
      .map(() => relative(root, f)));
    expect(typed).toEqual(['src/lib/vendorAccountability/derive.js']);
  });
});

// ONE LATE ITEM IS NAMED (owner, 12/26/2026, "Build it that way"): the link reads '1 late: <item>, <who>.' and opens it.
describe('the one late row and its words', () => {
  const row = (o) => ({ id: 'x', date: '2026-12-01', done: false, overdue: true, kind: 'vendor', ...o });
  it('is the row only when there is exactly one', () => {
    expect(soleLate([row({ id: 'a' })], '2026-12-27').id).toBe('a');
    expect(soleLate([row({ id: 'a' }), row({ id: 'b' })], '2026-12-27')).toBeNull();
    expect(soleLate([], '2026-12-27')).toBeNull();
  });
  it('names the item and who, with one period', () => {
    expect(lateWords(row({ label: 'Caterer: Tasting complete', what: 'Tasting complete', whom: 'Caterer' }))).toBe('1 late: Tasting complete, Caterer.');
    expect(lateWords(row({ what: 'Balance due', whom: 'Hearthstone Catering Co.' }))).toBe('1 late: Balance due, Hearthstone Catering Co.');
    expect(lateWords(row({ kind: 'task', label: 'Order the pies' }))).toBe('1 late: Order the pies.');
  });
});

// The rail's "N late" bead is a late door too (owner, 12/26/2026): every rail the shell draws hands it the same one.
describe('every rail the shell draws takes the late door', () => {
  it('each NeuShellRail passes onLate', () => {
    const shell = readFileSync(resolve(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    const rails = shell.split('\n').filter((l) => l.includes('<NeuShellRail '));
    expect(rails.length).toBeGreaterThan(0);
    for (const l of rails) expect(l).toContain('onLate={openLateBead}');
  });
});

// THE LATE CARD'S WORDS (owner, 12/27/2026: approved as Opus read them), pinned once.
describe('the late card says what a row does, and the key says what you see', () => {
  it('the line under the headline', () => {
    expect(lateHeroLine(2)).toBe('2 late. Open one to see what it needs.');
    expect(lateHeroLine(1)).toBe('1 late. Open it to see what it needs.');
  });
  it('the key', () => {
    expect(lateKeyWords(2, 'calendar')).toBe('See them in your calendar');
    expect(lateKeyWords(1, 'calendar')).toBe('See it in your calendar');
    expect(lateKeyWords(2, 'decisions')).toBe('See them in Calls to make');
    expect(lateKeyWords(1, 'decisions')).toBe('See it in Calls to make');
    expect(lateKeyWords(3, 'tasks')).toBe('See them in your checklist');
    expect(lateKeyWords(1, 'tasks')).toBe('See it in your checklist');
    expect(lateKeyWords(8, 'calendar')).toBe('See all 8 in your calendar');
  });
  // Owner, 12/27/2026 ("Approve both"): the card of steps before the day; its rows open a step, none is ticked there.
  it('the steps-before-day line says what a row does, after the gate’s own label', () => {
    expect(stepsHeroLine('3 steps before the day', 3)).toBe('3 steps before the day. Open one to see what it needs.');
    expect(stepsHeroLine('1 step before the day', 1)).toBe('1 step before the day. Open it to see what it needs.');
    expect(stepsHeroLine('1 step left today', 1)).toBe('1 step left today. Open it to see what it needs.');
  });
  it('the shell draws both from here', () => {
    const shell = readFileSync(resolve(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
    expect(shell).toContain('lateHeroLine(calmVeto.count)');
    expect(shell).toContain('lateKeyWords(lateRows.length, partsLateTo)');
    expect(shell).toContain('stepsHeroLine(calmVeto.label, calmVeto.count)');
    expect(shell).not.toContain('— tick {');
  });
});
