// ─── NEXT STEP IN A FRIEND'S WORDS (owner YES 12/10/2026, canvas Light-WM5 / Light-WM2) ───
// Source-reading: the shell wires the three lines; the list is hidden off-flag and scoped under the flag.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rd = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const SHELL = rd('src', 'HostShellV2.jsx');
const NEU = rd('src', 'neu.css');
const STYLES = rd('src', 'styles.css');
const LIB = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'nextStepWords.js'), 'utf8');

describe('Next step card wording', () => {
  it('the line under the headline is given the hero\'s own subject', () => {
    expect(SHELL).toMatch(/heroLate: heroLateSubject\(q0, event\)/);
  });
  it('a payments bundle names its vendors before "See all"', () => {
    const a = SHELL.indexOf('heroOwedRows(a, event)');
    const b = SHELL.indexOf("'Fold them away'", a);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(SHELL).toMatch(/'and ' \+ owed\.more \+ ' more'/);
  });
  it('amounts come from the vendor record, not from the card', () => {
    expect(LIB).toMatch(/vendorBalance\(v\)/);
  });
  it('the vendor list is hidden off-flag and every neu rule is scoped, with no literal or gradient', () => {
    expect(STYLES).toContain('.owed-list{ display:none; }');
    const part = NEU.slice(NEU.indexOf('── WHO IS WAITING'));
    const sel = part.split('\n').filter((l) => l.includes('{') && !l.startsWith('@') && !l.startsWith(' ') && !l.startsWith('/*'));
    expect(sel.length).toBeGreaterThan(2);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
