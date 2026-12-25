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

describe('ratchet: one writer of a step\'s owner', () => {
  const ROOTS = ['../src', '../../src/lib'];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? (f.name === '__tests__' ? [] : walk(path.join(d, f.name))) : /\.(js|jsx|mjs)$/.test(f.name) ? [path.join(d, f.name)] : []);
  it('no file but partOwners.js spreads a row and sets owner', () => {
    const bad = [];
    for (const r of ROOTS) for (const f of walk(new URL(r, import.meta.url).pathname)) {
      if (f.endsWith('partOwners.js')) continue;
      fs.readFileSync(f, 'utf8').split('\n').forEach((ln, i) => { if (/\{\s*\.\.\.[A-Za-z_.]+\s*,\s*owner\s*:/.test(ln)) bad.push(`${path.basename(f)}:${i + 1}`); });
    }
    expect(bad).toEqual([]);
  });
});
