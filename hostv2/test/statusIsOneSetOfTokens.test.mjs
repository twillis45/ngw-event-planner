// ─── STATUS IS COLOUR AGAIN, FROM ONE PLACE (owner 12/9/2026 8:24 PM "go with the before"; 9:52 PM "make sure we tokenized status") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const THEME = read('theme.js');
const T = JSON.parse(read('neuTokens.json'));

describe('done, needs you and now are one token each', () => {
  it('the tokens name the canvas colours; theme.js sets them', () => {
    expect(T.status).toMatchObject({ done: 'ok', needs: 'warnLight', now: 'accent' });
    for (const v of ['--neu-status-done', '--neu-status-needs', '--neu-status-now', '--neu-status-done-tint', '--neu-status-needs-tint']) expect(THEME).toContain("set('" + v + "'");
  });
  it('no status mark in the depth look reads a colour of its own', () => {
    expect(NEU).not.toContain('var(--neu-c-led-ok)');
    expect(NEU).not.toContain('var(--neu-c-led-warn)');
    expect(NEU).toContain('--ok-tint: var(--neu-status-done-tint);');
    expect(NEU).toContain('--warn-tint: var(--neu-status-needs-tint);');
    expect(NEU).toContain('--seg-done: var(--neu-status-done);');
  });
  it('done reads green again where the one-light pass made it ink (W9 before)', () => {
    expect(NEU).toContain('[data-neu] .bop-bought{ background:var(--neu-status-done); }');
    expect(NEU).toContain("[data-neu][data-neu] .yp-st.is-done::before{ content:''; width:7px; height:7px; border-radius:50%; background:var(--neu-status-done);");
    expect(NEU).toMatch(/\.mini\[style\*="--warn"\]::before\{[^}]*background:var\(--neu-status-needs\)/);
  });
});
