// ─── A ROLE HAS ITS OWN TOKEN (X1, owner 12/22/2026: single source, tokens over literals) ───
// The Next step plate's name line and its foot borrowed other roles' tokens: the name's top was `dnTop` (the BOARD's top), the foot was
// `stack` (the desktop's stack gap) or `dnTight` (a tile gap). Move the board's top and the name moved with it. They now read
// `dnPlateNameTop{D,IL}` and `dnPlateFoot{D,IL}`, at the SAME values the borrowed tokens had (8/6 and 18/10), and the spec reads them too.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(fs.readFileSync(path.join(SRC, 'src/neuTokens.json'), 'utf8'));
const dn = fs.readFileSync(path.join(SRC, 'src/neu-dn.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
const spec = fs.readFileSync(path.join(SRC, 'e2e/theDesktopNextStep.spec.mjs'), 'utf8');

// every rule that places the plate's name or sets the plate's padding for it
const rules = [...dn.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /neu-screen-name|\[data-sn-host\]/.test(m[1]));

describe('the plate name\'s top and the plate\'s foot are roles, with tokens of their own', () => {
  it('the four tokens exist at the values the borrowed ones had', () => {
    const s = tokens.space;
    expect([s.dnPlateNameTopD, s.dnPlateNameTopIL, s.dnPlateFootD, s.dnPlateFootIL]).toEqual([8, 6, 18, 10]);
  });
  it('(premise) the stylesheet has the name and plate rules to repoint', () => {
    expect(rules.length).toBeGreaterThanOrEqual(4);
  });
  it('those rules read the role tokens, not the board\'s top, the stack gap or the tile gap', () => {
    const borrowed = rules.filter((m) => /--neu-sp-(?:dnTop[A-Z]*|stack|dnTight)\b/.test(m[2]));
    expect(borrowed.map((m) => m[1].trim().slice(-60))).toEqual([]);
    expect(rules.filter((m) => /--neu-sp-dnPlateNameTop(?:D|IL)\b/.test(m[2])).length).toBeGreaterThanOrEqual(4);
    expect(rules.filter((m) => /--neu-sp-dnPlateFoot(?:D|IL)\b/.test(m[2])).length).toBeGreaterThanOrEqual(2);
  });
  it('the board\'s top token is still read where it is the board\'s top', () => {
    expect(dn.match(/var\(--neu-sp-dnTopD\)/g).length).toBeGreaterThanOrEqual(1);
    expect(dn.match(/var\(--neu-sp-dnTopIL\)/g).length).toBeGreaterThanOrEqual(1);
  });
  it('the desktop spec measures the name and the foot against the role tokens', () => {
    expect(spec).toMatch(/TOK\.space\['dnPlateNameTop' \+ k\]/);
    expect(spec).toMatch(/TOK\.space\['dnPlateFoot' \+ k\]/);
    expect(spec).not.toMatch(/TOK\.space\['dnTop' \+ k\]|TOK\.space\[k === 'D' \? 'stack' : 'dnTight'\]/);
  });
});
