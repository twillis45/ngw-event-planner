// ─── THE CARBON STAGE IS DARK IN BOTH THEMES (owner screenshot 12/9/2026 10:25 PM, light theme: the reveal's keys were
// light-plate keys on the dark stage, the lit key's words gone) ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const THEME = read('theme.js');

describe('keys on the carbon stage take the dark canvas in both themes', () => {
  it('theme.js always sets the dark canvas as --neu-d-*', () => {
    for (const k of ['page', 'ink', 'ink2', 'muted', 'sh-dark', 'sh-light', 'edge-hi', 'accent']) expect(THEME).toContain("set('--neu-d-" + k + "'");
  });
  it('the reveal and the welcome point their --neu-c-* at the dark set, and the recipes are re-read there', () => {
    expect(NEU).toContain('[data-neu] .reveal-stage, [data-neu] .content.welcome{ --neu-c-page: var(--neu-d-page);');
    expect(NEU).toContain("[data-neu], [data-neu] .reveal-stage, [data-neu] .content.welcome{\n  /* THE CANVAS'S TOKENS, NOT THE APP'S");
  });
});
