// ─── THE LIT KEY AND THE WORKING DOT UNDER REDUCED MOTION (owner screenshots 12/9/2026 10:58, 13:13; RULING 12/16/2026 03:57) ──
// 12/9: on Samsung, "Remove animations" turns reduced motion on, and the lit key's glow and a working line's dot kept breathing
// there as an opacity fade. 12/16 03:57-03:59 (owner, "follow the canvas on reduced motion"; the canvas says animation:none) REVERSED
// that: under reduced motion both are STILL, same colors (commit 60f79ae52). These pins followed the old fade (neu-lit-fade and
// neu-work-fade keyframes, `animation:... !important` fades) and were red since. They now pin the ruling: still, and nothing but
// opacity ever animates in the one fade that remains (neu-led-fade, the date and venue sheets' LED).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the depth look under reduced motion: the lit key and the working dot are still', () => {
  const KEYS = ['.hero.elegant .card.hero-card .cta', '.shell-cta .cta:first-of-type', '.gk.gk-v2 .primary', '.cta.big', '.neu-handoff-go', '.neu-live-done'];
  const list = (suffix) => KEYS.map((k) => '[data-neu] ' + k + ':not(.soft):not(:disabled)' + suffix).join(', ');
  it('the lit key is still under reduced motion: glow and LED have no animation, in the one list', () => {
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){\n  ' + list('::after') + '{ animation:none !important; transform:none; }');
    expect(NEU).toContain('\n  ' + list('::before') + '{ animation:none !important; }');
    // the 12/9 fade is gone: no key frames and no !important fade for the lit key to win back over styles.css
    expect(NEU).not.toContain('neu-lit-fade');
    // styles.css stops every animation under reduced motion with !important; the lit key now simply agrees with it.
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8')).toContain('*,*::before,*::after{transition:none!important; animation:none!important}');
  });
  it('a working line is a well, its dot breathes, and under reduced motion is still', () => {
    expect(NEU).toContain('[data-neu] .store-busy{ border:0; background:var(--neu-c-page); border-radius:18px; box-shadow:var(--neu-carve); animation:none; }');
    expect(NEU).toContain('@keyframes neu-work{ 0%,100%{ opacity:.35; transform:scale(.8); } 50%{ opacity:1; transform:none; } }');
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){ [data-neu] .store-busy-dot, [data-neu] .busy-dot{ animation:none !important; transform:none; } }');
    expect(NEU).not.toContain('neu-work-fade');
  });
  it('the one reduced-motion fade left changes opacity only', () => {
    const m = NEU.match(/@keyframes neu-led-fade\{(.*?)\} \}/);
    expect(m).toBeTruthy();
    expect(m[1]).not.toMatch(/transform|scale|translate/);
  });
  it('the lit key reads its numbers from the tokens', () => {
    const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
    const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');
    expect(TOK.lit.glow.opacityMax).toBe(1);
    expect(THEME).toContain("set('--neu-lit-breath', NEU_TOKENS.motion.dur.litBreath + 'ms');");
    // the glow reads it; the key's dot is still (owner 1/1/2027, replaces the 12/15 pulsing dot)
    expect(NEU).toContain('animation:neu-lit-glow var(--neu-lit-breath, 2400ms) ease-in-out infinite;');
  });
});
