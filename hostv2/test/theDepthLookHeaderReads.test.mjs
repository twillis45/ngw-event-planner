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
  it('the runway says its days once', () => {
    expect(NEU).toContain('[data-neu] .pulse-rw > .pulse-ends > span:last-child{ display:none; }');
  });
  it('choices are keys with no linen border, the suggested one lit', () => {
    expect(NEU).toContain('[data-neu][data-neu] .decopt.decopt:not(.pick){ border:0;');
    expect(NEU).toContain('[data-neu][data-neu] .decopt.decopt.pick{ border:0; background:var(--neu-c-page); box-shadow:var(--neu-lit); }');
    expect(NEU).toContain('--line: var(--neu-c-line);');
  });
});
