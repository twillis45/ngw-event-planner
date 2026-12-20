// ─── ROUND 2 (canvas WM4 "Run it again, round 2"; owner YES 12/10/2026) ──
// Behind ?neu=1, a plan just made by Run it again opens on its own welcome: last time's real figures, what comes with it,
// the note the host wrote, the date as the one lit key. The note rides at the top of Your plan (no part is recorded for it).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const SHELL = fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8');
const R2 = fs.readFileSync(path.join(SRC, 'NeuRoundTwo.jsx'), 'utf8');
const LIB = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'lib', 'roundTwo.js'), 'utf8');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const part = (() => { const a = NEU.lastIndexOf('/*', NEU.indexOf('── ROUND 2')); const b = NEU.indexOf('/* ── ', a + 5); return NEU.slice(a, b < 0 ? undefined : b); })();

describe('the round 2 welcome', () => {
  it('is taken from the original when Run it again copies, and shows only behind the flag', () => {
    expect(SHELL).toContain('copy.roundTwo = roundTwoFacts(src, profile);');
    expect(SHELL).toContain('{neuMode && stage === \'plan\' && event && roundTwoWelcomeOpen(event) && (');
  });
  it('says what the board says', () => {
    expect(R2).toContain('Comes with you');
    expect(R2).toContain('You wrote after the last one');
    expect(R2).toContain('One thing to decide: the date.');
    expect(R2).toContain('Pick the date');
    expect(LIB).toContain("'Your plan comes with you.'");
  });
  it('Pick the date opens the existing date flow', () => {
    expect(SHELL).toContain("patchEvent({ roundTwo: { ...roundTwoOf(event), welcomed: true } }); setSheet({ kind: 'date' });");
  });
  it('never claims the note is on Food: it is not tied to a part', () => {
    expect(R2).not.toMatch(/next to the ribs|It’s on Food/);
    expect(R2).toContain('It’s at the top of Your plan');
    expect(SHELL).toContain('<NeuRoundTwoNote lesson={roundTwoOf(event).lesson}');
  });
  it('reads real data only: no keyword guess, no invented figure', () => {
    expect(LIB).not.toMatch(/\.test\(|match\(|includes\('(food|rib)/i);
    expect(LIB).toContain('foodReceiptsOf(source)');
    expect(LIB).toContain('hostIntelligence');
  });
  it('is scoped, tokenised, one lit key, no gradient', () => {
    const sels = part.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g) || [];
    for (const s of sels) for (const one of s.split(',')) { const t = one.trim(); if (t && !t.startsWith('@')) expect(/^(\[data-neu\]|\.neu-)/.test(t), t).toBe(true); }
    expect(part).toContain('box-shadow:var(--neu-lit); }');
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    expect(part).toContain('prefers-reduced-motion');
  });
});
