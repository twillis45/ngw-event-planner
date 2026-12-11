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
  it('the steps are lights: done green, here blue, then "N of 5"', () => {
    expect(LC).toContain("className={'neu-lc-dot' + (on ? ' is-on' : st.done ? ' is-done' : '')}");
    expect(CSS).toContain('.neu-lc-dot.is-done::before{ background:var(--neu-status-done);');
    expect(CSS).toContain('.neu-lc-dot.is-on::before{ background:var(--neu-status-now);');
  });
  it('on the books leads with the engine count, and no list is not zero', () => {
    expect(LC).toContain('!Number.isFinite(lg.notBookedCount)) return null;');
    expect(LC).toContain("On the books · {roomCount > 0 ? 'still need a room'");
  });
  it('tokens only, scoped, no gradients', () => {
    const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
  });
});
