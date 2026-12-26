// ─── AMBER READS AMBER IN LIGHT (owner 12/9/2026 8:29 PM: "B and C") ──
// Light is never brown, so amber is never the colour of words in light. It
// comes back as (B) a full-amber light ringed so it holds on the pale plate,
// and (C) a fill under ink words. First screen: the over-budget panel.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const NEU = read('neu.css');
const T = JSON.parse(read('neuTokens.json'));

describe('amber reads amber in light', () => {
  it('the tokens: light warn words stay ink; the light and its ring are amber', () => {
    expect(T.color.light.warn).toBe(T.color.light.ink2);
    expect(T.color.light.warnLight).toBe('#F0A12E');
    expect(T.color.light.warnRing).toBe('#B06400');
    expect(T.color.dark.warnRing).toBe(T.color.dark.warnLight);
    expect(T.$light).toMatch(/never the colour of WORDS in light/);
    expect(read('theme.js')).toContain("set('--neu-c-led-warn-ring', NEU.warnRing);");
  });
  it('no stylesheet paints words in the amber LIGHT; the two known uses are glyphs', () => {
    const uses = fs.readdirSync(SRC).filter((f) => f.endsWith('.css')).flatMap((f) => [...read(f).matchAll(/([^{}]*)\{[^}]*(?<![-\w])color:\s*var\(--neu-(?:status-needs|c-warn-light)\)/g)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim()));
    expect(uses.sort()).toEqual(['[data-neu] .cal-late .gl[data-tone="warn"]', '[data-neu] .cal-mlate']);
  });
  it('(B) the over-budget light is ringed; the words stay ink', () => {
    expect(NEU).toContain('[data-neu] .bop-head{ color:var(--neu-c-ink);');
    expect(NEU).toMatch(/\[data-neu\] \.bop-head::before\{[^}]*box-shadow:0 0 0 1px var\(--neu-c-led-warn-ring\)/);
  });
  it('(C) the overrun past the budget is an amber fill, depth look only', () => {
    expect(NEU).toMatch(/\[data-neu\] \.bop-over\{ display:block;[^}]*background:var\(--neu-status-needs\);/);
    expect(read('styles.css')).toContain('.bop-over{ display:none; }');
    const shell = read('HostShellV2.jsx');
    expect(shell).toContain('<i className="bop-over" data-bop-over="" aria-hidden="true"');
    expect(shell).toContain("left: p.bar.budgetPct + '%', width: Math.max(0, p.bar.boughtPct + p.bar.stillPct - p.bar.budgetPct) + '%'");
  });
});
