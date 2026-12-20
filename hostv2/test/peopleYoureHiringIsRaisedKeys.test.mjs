// ─── PEOPLE YOU'RE HIRING, THE LIST (canvas HR1/HR12; owner 12/10/2026 6:24 AM) ──
// Behind ?neu=1 the vendors sheet's workstream chips are raised keys with a status light, the "between vendors" bar is a
// raised row with an amber light, the vendor cards are raised, and the booking pill and the card's one line are ink words
// with their light. Amber is never a fill or the colour of words.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const BLOCK = NEU.slice(NEU.lastIndexOf('/*', NEU.indexOf("PEOPLE YOU'RE HIRING, THE LIST")));
const SHELL = read('HostShellV2.jsx');

describe('people you are hiring, the list', () => {
  it('states ride data attributes the flag can read', () => {
    expect(SHELL).toContain("data-wstate={why ? 'needs' : done ? 'done' : 'open'}");
    expect(SHELL).toContain("data-vstate={vendorDepositOwed(v) ? 'needs' : (good || v.status === 'Deposit Paid') ? 'done' : v.status === 'Contracted' ? 'now' : 'open'}");
  });
  it('chips are raised keys, the bar a raised row, the cards raised', () => {
    expect(BLOCK).toContain('.wchip.done{ background:var(--neu-c-page); border:0; border-radius:var(--neu-r-key); box-shadow:var(--neu-raise-sm);');
    expect(BLOCK).toContain('.conflictbar{ justify-content:flex-start; background:var(--neu-c-page); color:var(--neu-c-ink); border-radius:var(--neu-r-row); box-shadow:var(--neu-raise-sm); }');
    expect(BLOCK).toContain('border-radius:var(--neu-r-card); box-shadow:var(--neu-raise); }');
  });
  it('words are ink with a light: done green, agreed blue, owed or overdue amber', () => {
    expect(BLOCK).toContain('button.vc-pill[data-vstate="done"]::before{ background:var(--neu-done)');
    expect(BLOCK).toContain('button.vc-pill[data-vstate="now"]::before{ background:var(--neu-now)');
    expect(BLOCK).toContain('button.vc-pill[data-vstate="needs"]::before{ background:var(--neu-status-needs)');
    expect(BLOCK).toContain('.vc-chip.warn::before{ background:var(--neu-status-needs)');
  });
  it('every selector is scoped, no colour literal, no gradient', () => {
    const body = BLOCK.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of body.matchAll(/(^|\})\s*([^{}]+)\{/g)) for (const sel of m[2].split(',')) expect(sel.trim().startsWith('[data-neu]')).toBe(true);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
