// ─── WEATHER GLYPHS ARE INK UNTIL THE WEATHER TOUCHES THE DAY (owner 12/9/2026 12:23: "go with recommendations for glyphs") ──
// Behind ?neu=1 a coloured glyph is a light. Weather glyphs draw in ink everywhere; colour only on the part that carries
// the news, and only in the weather pill (it shows only when the weather touches the day). Each moves once, then rests.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const TOK = JSON.parse(fs.readFileSync(path.join(SRC, 'neuTokens.json'), 'utf8'));

describe('the depth look keeps weather glyphs ink until the weather touches the day', () => {
  it('colour is off by default', () => {
    expect(NEU).toContain('[data-neu] .wx-g.wx-color .wx-sun, [data-neu] .wx-g.wx-color .wx-fall{ stroke:currentColor; }');
  });
  it('the weather pill colours only the part that carries the news, from the theme tones', () => {
    expect(NEU).toContain('[data-neu] .wxpill .wx-glyph{ color:var(--neu-c-ink); }');
    expect(NEU).toContain('[data-neu] .wxpill .wx-g .wx-sun{ stroke:var(--wx-sun); }');
    expect(NEU).toContain('[data-neu] .wxpill .wx-g .wx-fall{ stroke:var(--wx-fall); }');
  });
  it('moves once, never loops, and is still under reduced motion', () => {
    const moves = NEU.split('\n').filter(l => /animation:neu-wx-/.test(l));
    expect(moves.length).toBe(3);
    for (const l of moves) expect(l).not.toMatch(/infinite/);
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){ [data-neu] .wxpill .wx-g .wx-sun, [data-neu] .wxpill .wx-g .wx-fall{ animation:none; } }');
  });
  it('the token file records the rule', () => {
    expect(TOK.glyph.weather.colorWhen).toMatch(/touches the day/);
    expect(TOK.motion.moments.weather).toMatch(/once/);
    expect(TOK.haptic.forecastTurn.once).toBe(true);
  });
});
