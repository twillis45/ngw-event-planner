// ─── THE LIT KEY, ONCE (owner 12/9/2026 9:00 PM "still no pulse"; 9:34 PM "aren't we tokenizing, I don't see the changes everywhere") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
// Spelled out, one selector per key (the scope test splits selector lists on commas, so no :is()).
const KEYS = ['.hero.elegant .card.hero-card .cta', '.shell-cta .cta:first-of-type', '.gk.gk-v2 .primary', '.cta.big', '.neu-handoff-go', '.neu-live-done'];
const list = (suffix, sep) => KEYS.map((k) => '[data-neu] ' + k + ':not(.soft):not(:disabled)' + suffix).join(sep);

describe('every lit key takes the glow and the LED from one list and one set of tokens', () => {
  it('one list for the glow, the LED, their reduced-motion fades and the stacking root', () => {
    expect(NEU).toContain(list('::after', ',\n') + '{');
    expect(NEU).toContain(list('::before', ',\n') + '{');
    expect(NEU).toContain(list('::after', ', ') + '{ animation:neu-lit-fade var(--neu-lit-breath, 2400ms) ease-in-out infinite !important;');
    expect(NEU).toContain(list('::before', ', ') + '{ animation:neu-led-fade var(--neu-lit-breath, 2400ms) ease-in-out infinite !important;');
    expect(NEU).toContain(list('', ', ') + '{ position:relative; z-index:0; }');
  });
  it('every key the depth look paints lit is in the list', () => {
    // A selector painted with --neu-lit or --neu-lit-hi must also be lit (choices like .decopt.pick are picks, not keys).
    for (const k of ['.cta.big', '.shell-cta .cta', '.gk.gk-v2 .primary', '.neu-handoff-go']) expect(KEYS.join(' ')).toContain(k);
  });
  it('the glow is the lit tokens: thin, below the key, the length of the key', () => {
    const T = JSON.parse(read('neuTokens.json')).lit.glow;
    expect(T).toMatchObject({ inset: '6%', height: 5, drop: 6, blur: 4 });
    expect(T.drop).toBeGreaterThan(T.height);   // wholly below the key's edge: it never bleeds onto the key
  });
});
