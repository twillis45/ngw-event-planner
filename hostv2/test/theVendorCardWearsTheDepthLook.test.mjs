// ─── ONE VENDOR'S CARD WEARS THE DEPTH LOOK (canvas HR2–HR8; owner 12/10/2026 6:24 AM) ───────────────────
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const CSS = read('neu-vendorcard.css');
const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

describe('the opened vendor card, behind ?neu=1', () => {
  it('is loaded by the depth look', () => {
    expect(read('neu.css')).toContain("@import './neu-vendorcard.css';");
  });
  it('the ladder is raised keys: the step you are on stands up and is lit, steps behind it are done (green)', () => {
    expect(CSS).toContain('.vc-statuspick button.vc-pill[aria-pressed="true"]{ transform:translateY(var(--neu-lift-y)); color:var(--neu-c-ink); font-weight:700; box-shadow:var(--neu-lift), var(--neu-lip-now); }');
    expect(CSS).toContain('button.vc-pill:has(~ button.vc-pill[aria-pressed="true"])::before');
    expect(CSS).toContain('background:var(--neu-done)');
    expect(CSS).toContain('--neu-lip-done');
  });
  it('words stay ink; amber is a ringed light, never the colour of words', () => {
    expect(CSS).toContain('.vd-group-state.warn{ color:var(--neu-c-ink2); }');
    expect(CSS).toContain('.vc-chip{ color:var(--neu-c-ink); }');
    expect(CSS).toContain('var(--neu-c-led-warn-ring');
    expect(body).not.toMatch(/color:\s*var\(--(warn|neu-status-needs)\)/);
  });
  it('the card keeps its groups, its status taps and its holds (nothing restructured)', () => {
    const shell = read('HostShellV2.jsx');
    expect(shell).toContain('setVendorStatus(v, s)');
    expect(shell).toContain('<HoldToConfirm label="Mark deposit paid"');
    expect(shell).toContain('<HoldToConfirm label="Mark paid in full"');
    for (const g of ['who', 'stands', 'reach', 'money', 'said']) expect(shell).toContain('data-vgroup="' + g + '"');
  });
  it('the vendor-facing brief page is its own surface and carries no [data-neu], so it is not restyled here', () => {
    expect(read('VendorBriefV2.jsx')).not.toContain('data-neu');
  });
  it('tokens only, scoped, no gradients', () => {
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
    expect(body).not.toContain(':is(');
  });
});
