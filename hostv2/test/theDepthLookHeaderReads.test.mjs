// ─── THE DEPTH LOOK'S HEADER AND CHOICES READ (owner screenshot, 12/9/2026 9:33 AM) ──
// "Move" Rename up beside the name; "3 days" said twice (date line and the
// runway's far end); "many contrast lost" (choices drawn as beige-outlined
// rows on the plate). Behind ?neu=1 only: Rename is a round pencil key on the
// name's line; the runway's far end steps aside and "N this week" sits under
// the track; choices are raised keys, the suggested one lit; hairlines take
// the canvas's line token.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SHELL = fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the depth look’s header and choices read', () => {
  it('Rename is a round pencil key, only behind the flag', () => {
    expect(SHELL).toContain(`{neuMode ? <Glyph name="pencil" /> : '✎ Rename'}`);
    expect(SHELL).toContain(`aria-label={neuMode ? 'Rename' : undefined}`);
    expect(NEU).toContain('[data-neu] .tt-nameit.neu-rename{ order:-2;');
  });
  it('the rename key sits level with the search key', () => {
    expect(NEU).toContain('[data-neu][data-bp="mobile"] .app.has-phone-search .tt-head .tt-nameit.neu-rename{ position:absolute; top:0; right:56px; margin:0 !important; }');
  });
  it('every colour of the light theme is the canvas: no linen, no honey, no amber words', () => {
    for (const t of ['--sel-bg: var(--neu-c-page);', '--warn-tint: var(--neu-status-needs-tint);', '--field: var(--neu-c-well);', '--scrim: color-mix(in srgb, var(--neu-c-sh-deep) 70%, transparent);']) expect(NEU).toContain(t);
    const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
    expect(TOK.color.light.warn).toBe('#2E3238');
  });
  it('the runway says its days once', () => {
    expect(NEU).toContain('[data-neu] .pulse-rw > .pulse-ends > span:last-child{ display:none; }');
  });
  it('choices are keys with no linen border, the suggested one lit', () => {
    expect(NEU).toContain('[data-neu][data-neu] .decopt.decopt:not(.pick){ border:0;');
    expect(NEU).toContain('[data-neu][data-neu] .decopt.decopt.pick{ border:0; background:var(--neu-c-page); box-shadow:var(--neu-lit); }');
    expect(NEU).toContain('--line: var(--neu-c-line);');
  });
  // Told, not tapped (owner 12/28/2026). Flat until the styling diag of 12/31/2026 (owner: "Don't think it's consistent"): now the chosen
  // row of the option list, with the Budget list's recipe.
  it('where "Go with …" shows, the suggested choice is told instead: the chosen option row, never the lit key', () => {
    expect(NEU).toContain('[data-neu][data-neu] .decopt.decopt.pick[data-told], [data-neu][data-neu] .decopt.decopt.pick[data-told]:active{ background:var(--neu-c-page); border:0; box-shadow:var(--neu-lift), var(--neu-lip-now); padding-inline:var(--sp-3); border-radius:var(--neu-r-key); cursor:default; }');
  });
});
