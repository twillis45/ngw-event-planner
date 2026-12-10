// ─── THE DAY IN THE DEPTH LOOK (owner 12/9/2026 12:45: "do the recommended"; phone screens in order) ──
// Behind ?neu=1: the moment that is now is a raised plate, later rows lose hairlines, small keys are raised ink keys
// pressed on touch, a tick box is a carved square.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = NEU.slice(NEU.indexOf('── THE DAY'));
const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu.css'), 'utf8');
const part = sect(NEU, '── THE DAY (');

describe('The Day in the depth look', () => {
  it('every rule is behind the flag', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(6);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
  });
  it('now is a raised plate; later has no hairline; keys press', () => {
    expect(part).toContain('[data-neu] .now-card{ background:var(--neu-c-page); border-color:transparent; border-radius:28px; box-shadow:var(--neu-raise); }');
    expect(part).toContain('[data-neu] .later-row{ border-top:0;');
    expect(part).toContain('[data-neu][data-neu][data-neu] .mini:active{ transform:none; box-shadow:var(--neu-press); }');
    expect(part).toContain('[data-neu] .frow{ border-top:0; border-radius:16px; }');
    expect(part).toContain('[data-neu] .fcheck{ border-color:transparent; border-radius:7px; box-shadow:var(--neu-carve); }');
  });
  it("the walk's time line is never amber (brown in light), and chips are keys", () => {
    expect(part).toContain('[data-neu] .now-label, [data-neu] .now-label[style]{ color:var(--neu-c-ink2) !important; }');
    expect(part).toContain('[data-neu][data-neu][data-neu] .chip[aria-pressed="true"], [data-neu][data-neu][data-neu] .chip[aria-checked="true"]{');
    expect(part).toContain('[data-neu] .meta-dot{ background:var(--neu-c-ink2) !important; }');
  });
  it('the dial turns: the ring rotates the moment to the top, and a drag turns it notch by notch', () => {
    const DIAL = fs.readFileSync(path.join(__dirname, '..', 'src', 'NeuDayDial.jsx'), 'utf8');
    const CSS = fs.readFileSync(path.join(__dirname, '..', 'src', 'neu-money.css'), 'utf8');
    expect(DIAL).toContain("className={'neu-dial-ring' + (turn != null ? ' is-turning' : '')} style={{ transform: 'rotate(' + ringDeg + 'deg)' }}");
    expect(DIAL).toContain('onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}');
    expect(DIAL).toContain('navigator.vibrate(5)');
    expect(DIAL.indexOf('useState(null)')).toBeLessThan(DIAL.indexOf('return null'));
    expect(CSS).toContain('.neu-dial-ring{ position:absolute; inset:0; border-radius:50%; touch-action:none; transition:transform 240ms');
    expect(CSS).toContain('@media (prefers-reduced-motion:reduce){ .neu-dial-ring{ transition:none; } }');
  });
  it('no colour literal, no gradient, no accent', () => {
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
});
