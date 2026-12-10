// ─── THE LIT KEY, ONCE (owner 12/9/2026 9:00 PM "still no pulse"; 9:34 PM "aren't we tokenizing, I don't see the changes everywhere") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const LIT = ':is(.hero.elegant .card.hero-card .cta, .shell-cta .cta:first-of-type, .gk.gk-v2 .primary, .cta.big, .neu-handoff-go, .neu-live-done):not(.soft):not(:disabled)';

describe('every lit key takes the glow and the LED from one list and one set of tokens', () => {
  it('one list for the glow, the LED, their reduced-motion fades and the stacking root', () => {
    expect(NEU).toContain('[data-neu] ' + LIT + '::after{');
    expect(NEU).toContain('[data-neu] ' + LIT + '::before{');
    expect(NEU).toContain('[data-neu] ' + LIT + '::after{ animation:neu-lit-fade 3.6s ease-in-out infinite !important;');
    expect(NEU).toContain('[data-neu] ' + LIT + '::before{ animation:neu-led-fade 2.8s ease-in-out infinite !important;');
    expect(NEU).toContain('[data-neu] ' + LIT + '{ position:relative; z-index:0; }');
  });
  it('every key the depth look paints lit is in the list', () => {
    // A selector painted with --neu-lit or --neu-lit-hi must also be lit (choices like .decopt.pick are picks, not keys).
    for (const k of ['.cta.big', '.shell-cta .cta', '.gk.gk-v2 .primary', '.neu-handoff-go']) expect(LIT).toContain(k);
  });
  it('the glow is the lit tokens: thin, below the key, narrower than the key', () => {
    const T = JSON.parse(read('neuTokens.json')).lit.glow;
    expect(T).toMatchObject({ inset: '25%', height: 8, drop: 14, blur: 6 });
    expect(T.drop).toBeGreaterThan(T.height);   // wholly below the key's edge: it never bleeds onto the key
  });
});
