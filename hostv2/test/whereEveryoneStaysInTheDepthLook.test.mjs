// ─── WHERE EVERYONE STAYS IN THE DEPTH LOOK (canvas LD1–LD3; owner 12/10 "Needs parity update") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const LC = read('LodgingCockpit.jsx');
const CSS = read('neu-lodging.css');

describe('the lodging page wears the depth look behind the flag', () => {
  it('its own frame carries the flag, and every new piece is hidden without it', () => {
    expect(LC).toContain("data-neu={(() => { try { return neuOn(window.location.search) ? '1' : undefined; }");
    expect(LC).toContain('.neu-lc-steps,.neu-lc-count,.neu-lc-led{display:none}');
    expect(read('neu.css')).toContain("@import './neu-lodging.css';");
  });
  it('the steps are the shared status dots on touch-size keys: done green, here blue, later grey, then "Step N of 5 · label" on one line', () => {
    // 12/15/2026 redesign: the dot is the ONE status dot (.neu-light, the dome recipe), not a dot drawn here
    expect(LC).toContain("<i className={'neu-light ' + (on ? 'is-now' : st.done ? 'is-done' : 'is-open')} aria-hidden=\"true\" />");
    expect(LC).toContain('Step {Math.max(0, LODGING_STAGES.indexOf(stage)) + 1} of {LODGING_STAGES.length} · {STEP_LABEL[stage]}');
    expect(CSS).toContain('.neu-lc-step-line{');
    expect(CSS).toMatch(/\.neu-lc-dot\{ width:44px; height:44px;/);
    expect(CSS).not.toMatch(/\.neu-lc-dot[^{]*::before/);
  });
  it('on the books leads with the engine count, and no list is not zero', () => {
    expect(LC).toContain('!Number.isFinite(lg.notBookedCount)) return null;');
    expect(LC).toContain("On the books · {roomCount > 0 ? 'still need a room'");
  });
  it('tokens only, scoped, no gradients', () => {
    const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) if (!m[1].trim().startsWith('@media')) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
  });
});
