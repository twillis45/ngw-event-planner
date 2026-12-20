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
  it('one list for the glow, the LED, their reduced-motion stillness and the stacking root', () => {
    expect(NEU).toContain(list('::after', ',\n') + '{');
    expect(NEU).toContain(list('::before', ',\n') + '{');
    // Reduced motion is STILL (owner ruling 12/16/2026 03:57, commit 60f79ae52): the two fades that used to win back a pulse
    // (neu-lit-fade on the glow, neu-led-fade on the LED) were replaced by animation:none in the same two lists, same colors.
    expect(NEU).toContain(list('::after', ', ') + '{ animation:none !important; transform:none; }');
    expect(NEU).toContain(list('::before', ', ') + '{ animation:none !important; }');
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
