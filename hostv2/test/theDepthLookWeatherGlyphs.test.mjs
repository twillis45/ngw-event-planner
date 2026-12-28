// ─── WEATHER GLYPHS ARE INK UNTIL THE WEATHER TOUCHES THE DAY (owner 12/9/2026 12:23: "go with recommendations for glyphs") ──
// Behind ?neu=1 a coloured glyph is a light. Weather glyphs draw in ink everywhere; colour only on the part that carries
// the news, and only in the weather alert (it shows only when the weather touches the day). Owner 12/28/2026 ("loop 5 to 10
// times then stop") replaces the once: each kind's moving part loops 5 times, about 0.9 s, after the opening screen.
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
    expect(NEU).toContain('[data-neu] .wx-glyph{ color:var(--neu-c-ink); }');
    expect(NEU).toContain('[data-neu] .wxpill .wx-g .wx-sun{ stroke:var(--wx-sun); }');
    expect(NEU).toContain('[data-neu] .wxpill .wx-g .wx-fall{ stroke:var(--wx-fall); }');
  });
  it('loops the five times the token says, never forever, after the opening screen, never on a still row', () => {
    const moves = NEU.split('\n').filter(l => /animation:neu-wx-/.test(l));
    expect(moves.length).toBe(4);
    for (const l of moves) {
      expect(l).toMatch(/^\[data-neu\]\.stagewrap:not\(\[data-cover\]\) \.wx-g.*:not\(\.wx-still\)/);
      expect(l).toContain('var(--neu-wx-loop)'); expect(l).toContain('var(--neu-wx-after) var(--neu-wx-loops)');
      expect(l).not.toMatch(/infinite/);
    }
    expect([TOK.glyph.weather.loops, TOK.motion.dur.wxLoop]).toEqual([5, 900]);
    expect(TOK.glyph.weather.loops * TOK.motion.dur.wxLoop + 2 * TOK.motion.dur.wxStep, 'under 5 s, so no pause control').toBeLessThan(5000);
    expect(NEU).toContain('@media (prefers-reduced-motion:reduce){ [data-neu].stagewrap[data-neu] .wx-g :is(.wx-fall, .wx-sun, .wx-drift){ animation:none; } }');
  });
  it('every weather kind has a moving part', () => {
    const G = fs.readFileSync(path.join(SRC, 'glyphs.jsx'), 'utf8').split('const G = {')[1].split('export const WEATHER_GLYPH_KINDS')[0];
    const kinds = G.split(/\n  (?=[a-z]+:)/).slice(1);
    expect(kinds.map((k) => k.split(':')[0])).toEqual(['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'storm', 'snow', 'sleet', 'wind']);
    for (const k of kinds) expect(k, k.split(':')[0]).toMatch(/wx-(fall|sun|drift)/);
  });
  it('calendar list rows stay still', () => {
    expect(fs.readFileSync(path.join(SRC, 'CalendarSheet.jsx'), 'utf8')).toContain('weatherGlyph(wx.kind, { still: true })');
  });
  it('the token file records the rule', () => {
    expect(TOK.glyph.weather.colorWhen).toMatch(/touches the day/);
    expect(TOK.motion.moments.weather).toMatch(/loops 5 times/);
    expect(TOK.haptic.forecastTurn.once).toBe(true);
  });
});
