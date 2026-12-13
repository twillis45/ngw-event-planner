// ─── THE LIT KEY AND THE WORKING DOT BREATHE ON SAMSUNG (owner screenshots 12/9/2026 10:58, 13:13) ──
// Samsung's "Remove animations" and power saving turn on reduced motion. Behind ?neu=1 the lit key's glow and a working
// line's dot keep breathing there, as an opacity fade only: nothing moves, grows or flashes.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');

describe('the depth look keeps breathing under reduced motion, by fading only', () => {
  it('the lit key fades under reduced motion', () => {
    expect(NEU).toContain('[data-neu] .hero.elegant .card.hero-card .cta:not(.soft):not(:disabled)::after, [data-neu] .shell-cta .cta:first-of-type:not(.soft):not(:disabled)::after, [data-neu] .gk.gk-v2 .primary:not(.soft):not(:disabled)::after, [data-neu] .cta.big:not(.soft):not(:disabled)::after, [data-neu] .neu-handoff-go:not(.soft):not(:disabled)::after, [data-neu] .neu-live-done:not(.soft):not(:disabled)::after{ animation:neu-lit-fade var(--neu-lit-breath, 2400ms) ease-in-out infinite !important; transform:none; }');
    expect(NEU).toContain('@keyframes neu-lit-fade{ 0%,100%{ opacity:var(--neu-rm-op-min, .35); } 50%{ opacity:var(--neu-rm-op-max, 1); } }');
    expect(NEU).toContain('[data-neu] .hero.elegant .card.hero-card .cta:not(.soft):not(:disabled)::before, [data-neu] .shell-cta .cta:first-of-type:not(.soft):not(:disabled)::before, [data-neu] .gk.gk-v2 .primary:not(.soft):not(:disabled)::before, [data-neu] .cta.big:not(.soft):not(:disabled)::before, [data-neu] .neu-handoff-go:not(.soft):not(:disabled)::before, [data-neu] .neu-live-done:not(.soft):not(:disabled)::before{ animation:neu-led-fade var(--neu-lit-breath, 2400ms) ease-in-out infinite !important; }');
    // styles.css stops every animation under reduced motion with !important; only !important wins back (owner 12/9 9:21 PM).
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8')).toContain('*,*::before,*::after{transition:none!important; animation:none!important}');
  });
  it('a working line is a well, its dot breathes, and under reduced motion fades only', () => {
    expect(NEU).toContain('[data-neu] .store-busy{ border:0; background:var(--neu-c-page); border-radius:18px; box-shadow:var(--neu-carve); animation:none; }');
    expect(NEU).toContain('@keyframes neu-work-fade{ 0%,100%{ opacity:.35; } 50%{ opacity:1; } }');
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){ [data-neu] .store-busy-dot, [data-neu] .busy-dot{ animation:neu-work-fade 2s ease-in-out infinite !important; transform:none; } }');
  });
  it('the reduced-motion keyframes change opacity only', () => {
    for (const k of ['neu-lit-fade', 'neu-work-fade', 'neu-led-fade']) {
      const m = NEU.match(new RegExp('@keyframes ' + k + '\\{(.*?)\\} \\}'));
      expect(m).toBeTruthy();
      expect(m[1]).not.toMatch(/transform|scale|translate/);
    }
  });
  it('the lit key reads its numbers from the tokens', () => {
    const TOK = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'neuTokens.json'), 'utf8'));
    const THEME = fs.readFileSync(path.join(__dirname, '..', 'src', 'theme.js'), 'utf8');
    expect(TOK.lit.glow.opacityMax).toBe(1);
    expect(THEME).toContain("set('--neu-lit-breath', NEU_TOKENS.motion.dur.litBreath + 'ms');");
    expect(NEU).toContain('animation:neu-led-breath var(--neu-lit-breath, 2400ms) ease-in-out infinite;');
  });
});
