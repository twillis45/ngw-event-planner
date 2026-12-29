// ─── SPACE AND SEATS HAND OVER (canvas HO4, HO5; owner 12/9/2026) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { spaceDoneCopy, seatingDoneCopy } from '../src/partDone.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');

describe("Space's and Seats' done cards", () => {
  it('Space names helpers and what still goes back, from the page’s own state', () => {
    const c = spaceDoneCopy({ helpers: [{ helperName: 'Jordan', label: 'The grill' }, { helperName: 'Rae', label: 'Drinks and ice' }], borrowed: { total: 2, stillToGo: 'Aunt Dee (canopies) · Marcus (chairs)' }, lead: { title: 'Walk the day', reason: '' } });
    expect(c.title).toBe('That’s the space.');
    expect(c.line).toBe('Your helpers know their part. Still to go back after: Aunt Dee (canopies) · Marcus (chairs).');
    expect(c.bringers.shown).toEqual([{ who: 'Jordan', what: 'the grill' }, { who: 'Rae', what: 'drinks and ice' }]);
    expect(spaceDoneCopy({ helpers: [], borrowed: { total: 0 }, lead: null }).line).toBe('Everything is covered.');
  });
  it('Seats names each table and who sits there', () => {
    const g = (n) => ({ name: n });
    const c = seatingDoneCopy({ tables: [{ label: 'Table 1', guests: [g('Aunt Dee'), g('Jordan Ellis'), g('Cy'), g('Di')] }, { label: 'Table 2', guests: [g('Rae'), g('Bo'), g('Sam')] }], seated: 7, lead: null });
    expect(c.title).toBe('Everyone has a seat.');
    expect(c.line).toBe('2 tables, 7 people, everyone seated.');
    expect(c.bringers.shown).toEqual([{ who: 'Table 1', what: 'Aunt Dee, Jordan Ellis and 2 more' }, { who: 'Table 2', what: 'Rae, Bo and Sam' }]);
  });
  // #85, owner 12/28/2026: with a reply still open the card never says everyone.
  it('Seats with a reply still open says they are set for now', () => {
    const c = seatingDoneCopy({ tables: [{ label: 'Table 1', guests: [{ name: 'Rae' }] }], seated: 1, forNow: true, lead: null });
    expect(c.title).toBe('Seats set for now.');
    expect(c.line).toBe('One table, 1 person.');
    expect(c.title + ' ' + c.line).not.toMatch(/everyone/i);
  });
  it('both show only behind the flag when the path is done; Seats only with nobody unseated', () => {
    expect(read('SpacePartPage.jsx')).toContain("const spDone = neuIsOn() && pathStatus(path) === 'done' ? spaceDoneCopy(");
    expect(read('SeatingPartPage.jsx')).toContain("const seDone = neuIsOn() && s.toSeat > 0 && s.placed >= s.toSeat && pathStatus(path) === 'done' ? seatingDoneCopy(");
    expect(read('PartsKitV2.jsx')).toContain('common={common} onBack={onBack} />}');
  });
});
