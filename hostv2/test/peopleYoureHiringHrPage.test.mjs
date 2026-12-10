// ─── PEOPLE YOU'RE HIRING, THE HR WORKFLOW ON THE PART PAGE (canvas HR0–HR4, HR11; owner 12/10/2026) ───────────────
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const CSS = read('neu-hiring.css');
const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const PAGE = read('VendorsPartPage.jsx');
const VIEWS = read('NeuHiring.jsx');
const SHELL = read('HostShellV2.jsx');

describe('the depth look on People you’re hiring, behind ?neu=1', () => {
  it('is loaded by the depth look, and the classic page is still its own props', () => {
    expect(read('neu.css')).toContain("@import './neu-hiring.css';");
    expect(PAGE).toContain('const neu = neuIsOn();');
    expect(PAGE).toContain("'Booked so far'");   // the classic hero, untouched
    expect(PAGE).toContain('<EngineBlock engine={engine} />');
  });
  it('HR1: one sunken row per playbook role from the shell’s own vendorPlan, with a Hire | DIY switch', () => {
    expect(PAGE).toContain('a.vendorPlan');
    expect(PAGE).toContain('c.altToDIY');
    expect(VIEWS).toContain('data-hr-hire');
    expect(VIEWS).toContain('data-hr-diy');
    expect(VIEWS).toContain('Helping, not hired');
    expect(VIEWS).toContain('People this kind of event usually needs');
    expect(CSS).toContain('.neu-hr-role{');
    expect(CSS).toContain('box-shadow:var(--neu-carve)');
  });
  it('the strip is one light per step, with the lit step’s name and “N of M”', () => {
    expect(VIEWS).toContain("className={'neu-hr-dot is-' + st.state}");
    expect(VIEWS).toContain('{done} of {steps.length}');
  });
  it('HR2/HR3: the one card holds the existing hold for money and sends, never a tap', () => {
    expect(VIEWS).toContain('label="Hold to mark the deposit paid"');
    expect(VIEWS).toContain('label="Hold to text them"');
    expect(VIEWS).toContain("import HoldToConfirm from './HoldToConfirm.jsx';");
    expect(VIEWS).toContain('Paste their email or text');
    expect(VIEWS).toContain('Confirmed for the day.');
  });
  it('Call | Text | Email open the phone’s own apps, and are carved and inert when the card holds nothing to open', () => {
    expect(VIEWS).toContain("contactHref('call', reach)");
    expect(VIEWS).toContain('aria-disabled="true"');
  });
  it('the shell’s a-object reuses its existing writers (markDepositPaid, shareVendorBrief, setVendorReplyOpen, patchEvent)', () => {
    expect(SHELL).toContain('markDepositPaid: (id) =>');
    expect(SHELL).toContain('if (v) markDepositPaid(v);');
    expect(SHELL).toContain('if (v) shareVendorBrief(v);');
    expect(SHELL).toContain('pasteReply: (id) => { setVendorReplyOpen(id);');
    expect(SHELL).toContain('patchEvent({ vendorDiy: cur }');
    expect(SHELL).toContain('vendorPlan,');
  });
  it('DIY is event.vendorDiy through patchEvent and never deletes a vendor; a booked role cannot be set to DIY', () => {
    expect(SHELL).toContain('if (on) cur[category] = true; else delete cur[category];');
    expect(VIEWS).toContain('disabled={r.booked}');
    expect(read('../../src/lib/surfaceRegistry.js')).toContain('event.vendorDiy[row.category]');
  });
  it('keeps the shell’s saved line with its Undo above the strip', () => {
    expect(PAGE).toContain('common && common.status');
  });
  it('tokens only, scoped, no gradients, no amber words', () => {
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
    expect(body).not.toContain(':is(');
    expect(body).not.toMatch(/color:\s*var\(--(warn|neu-status-needs)\)/);
  });
  it('owner-facing changes cite the owner and the board', () => {
    expect(VIEWS).toContain('owner 12/10');
    expect(CSS).toContain('HR0–HR4, HR11');
  });
});
