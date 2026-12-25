// A step handed to someone else must not keep the PREVIOUS person's guestId (review HP M1): guestId beats the name, so the old
// id would send the new helper's link and email to the old person. ONE writer sets an owner (lib/partOwners.withOwner); a ratchet
// fails any other place that spreads a row and sets `owner:`.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { withOwner, handOffPart } from '../../src/lib/partOwners.js';
import { playbookChecklist } from '../../src/lib/playbooks/index.js';
import { deriveHelperResponsibilities } from '../../src/lib/helperResponsibility.js';

const guests = [{ id: 'g-jordan', name: 'Jordan Avery', rsvp: 'Yes' }, { id: 'g-priya', name: 'Priya Nair', rsvp: 'Yes' }];
const row = { id: 't1', task: 'Pick up the ice', owner: 'Jordan Avery', guestId: 'g-jordan', done: false, week: 'Week of' };

describe('reassigning a step', () => {
  it('withOwner sets the owner, drops guestId and keeps every other field', () => {
    const r = withOwner(row, 'Priya Nair');
    expect(r.owner).toBe('Priya Nair'); expect('guestId' in r).toBe(false);
    expect(r.task).toBe(row.task); expect(r.id).toBe('t1');
  });
  it('the helper then resolves to the NEW person, not the old id', () => {
    const e = { id: 'x', guests, timeline: [withOwner(row, 'Priya Nair')] };
    expect(deriveHelperResponsibilities(e).helpers[0].guestId).toBe('g-priya');
  });
  it('handing a part off (handOffPart) drops the old guestId on every row it reassigns', () => {
    const base = { id: 'c1', name: 'Test Cookout', type: 'Cookout', playbook: 'theCookout', date: '2026-12-12', guestEstimate: 12, guestCount: 12, guests };
    const ev = { ...base, timeline: (playbookChecklist(base) || []).map((r) => ({ id: r.id, task: r.task, owner: 'Jordan Avery', guestId: 'g-jordan', done: false })) };
    const h = handOffPart(ev, 'food', 'Priya Nair');
    expect(h.count).toBeGreaterThan(0);
    const moved = h.timeline.filter((r) => r.owner === 'Priya Nair');
    expect(moved.length).toBe(h.count);
    for (const r of moved) expect(r.guestId).toBeUndefined();
  });
});

// The detector: a spread object that also names `owner` (any order, any lines, shorthand or `owner:`), or `x.owner = ...`.
// Comments are stripped first. Exposed so the ratchet itself is tested on shapes that must and must not be caught.
const ownerWrites = (text) => {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const out = [];
  for (const m of code.matchAll(/\{\s*\.\.\.[\w.$[\]]+[^{}]*?\bowner\b\s*(?::|,|\})/g)) out.push(m[0].replace(/\s+/g, ' ').slice(0, 60));
  for (const m of code.matchAll(/\.owner\s*=[^=]/g)) out.push(m[0]);
  return out;
};

describe('ratchet detector', () => {
  it('catches every spread shape, shorthand and assignment', () => {
    for (const src of ['x.map(t => ({ ...t, owner: who }))', 'x.map(t => ({ ...t, done: false, owner: who }))', '({ ...t,\n  done: false,\n  owner })', 'row.owner = who;', '({ ...t, note: 1, owner: who, done: 2 })'])
      expect(ownerWrites(src).length, src).toBeGreaterThan(0);
  });
  it('lets reads, comments and other objects through', () => {
    for (const src of ['const o = t.owner === who;', '// { ...t, owner: who }', '({ ...t, ownerName: who })', 'x = { owner: who }', 'if (a.owner == b) {}'])
      expect(ownerWrites(src), src).toEqual([]);
  });
});

describe('ratchet: one writer of a step\'s owner', () => {
  const ROOTS = ['../src', '../../src/lib', '../../src/plan', '../../src/App.js'];
  // Shrink-only exceptions: file (by suffix) -> how many matches it may hold. Adding or raising one needs the owner.
  const KNOWN = {
    'lib/knowledge/governedOwnership.js': { n: 3, why: 'the owner of a governed DATA FIELD (e.g. sourcingPrices), not a step row' },
    'src/App.js': { n: 1, why: 'FROZEN legacy shell: onReassignDecision keeps the old guestId. OWNER NEEDED: unfreeze for a data-loss-class fix, or leave (review HP2 F1)' },
  };
  const walk = (d) => (fs.statSync(d).isFile() ? [d] : fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? (f.name === '__tests__' ? [] : walk(path.join(d, f.name))) : /\.(js|jsx|mjs)$/.test(f.name) ? [path.join(d, f.name)] : []));
  it('no file but partOwners.js writes a step owner, beyond the listed exceptions', () => {
    const found = {};
    for (const r of ROOTS) for (const f of walk(new URL(r, import.meta.url).pathname)) {
      if (f.endsWith('lib/partOwners.js')) continue;
      const n = ownerWrites(fs.readFileSync(f, 'utf8')).length;
      if (n) found[f] = n;
    }
    const seen = {};
    for (const [f, n] of Object.entries(found)) {
      const k = Object.keys(KNOWN).find((x) => f.endsWith(x));
      seen[k || f] = n;
    }
    const want = Object.fromEntries(Object.entries(KNOWN).map(([k, v]) => [k, v.n]));
    expect(seen).toEqual(want);   // a new writer fails; a fixed exception must be removed from KNOWN in the same commit
  });
});
