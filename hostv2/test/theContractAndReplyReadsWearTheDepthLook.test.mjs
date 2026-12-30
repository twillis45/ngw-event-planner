// ─── READING THE CONTRACT (canvas HR9) AND A VENDOR'S REPLY (canvas HR10) WEAR THE DEPTH LOOK ────────────────
// Both blocks already exist in the shell and render only when the AI service is configured. This change is class
// names and data attributes in the JSX plus rules in neu-vendorcard.css; the behaviour is the old behaviour:
// the reply read proposes, the host keeps or drops each change (the verbatim quote stays under it), and nothing is
// saved until Apply; the contract read is labelled as read by AI, dismissible, and writes nothing.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const CSS = read('neu-vendorcard.css');
const body = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = read('HostShellV2.jsx');

describe('the reply read (HR10), behind ?neu=1', () => {
  it('keeps its behaviour: proposes, quotes the vendor, applies only what is kept', () => {
    expect(shell).toContain('buildReplyDiff(data.fields, vendor, replyText)');
    expect(shell).toContain('writeVendor(vendor.id, patch, replyLogEntry(result.rows))');
    expect(shell).toContain('nothing saves until you apply it');
    expect(shell).toContain('“{row.evidence}”');
    expect(shell).toContain('No supporting quote from the reply');
  });
  it('carries the hooks the depth look styles', () => {
    for (const c of ['vd-reply"', 'vd-reply-rows', 'vd-reply-row', 'vd-reply-quote', 'vd-reply-apply', 'vd-reply-discard', 'vd-reply-from', 'vd-reply-to']) expect(shell).toContain(c);
  });
  it('each change is a row with a light (green kept, carved dropped), Apply is the one lit key', () => {
    expect(CSS).toContain('.vd-reply-row input[type="checkbox"]:checked{ background:var(--neu-done); box-shadow:var(--neu-glow-done); }');
    expect(CSS).toContain(".vd-reply-row.on::after{ content:'Keep'; }");
    expect(CSS).toContain('.vd-reply-apply{ flex:1 1 0; min-height:52px; border-radius:20px; background:var(--neu-c-page); color:var(--neu-c-ink); font-weight:600; box-shadow:var(--neu-lit); }');
    expect(CSS).toContain('.vd-reply-rows{');
    expect(CSS).toContain('box-shadow:var(--neu-raise)');
  });
});

describe('the contract read (HR9), behind ?neu=1', () => {
  it('keeps its behaviour: the read-by-AI flag, dismissible, shows only what the extraction returns', () => {
    expect(shell).toContain('Read by AI. Check it against your contract.');
    expect(shell).toContain('setContractExtracted(m => ({ ...m, [v.id]: null }))');
    for (const f of ['ex.action_items', 'ex.key_dates', 'ex.cancellation_policy']) expect(shell).toContain(f);
    // Owner 12/30/2026: the verify warning showed twice. The header's line above is the one; the server's disclaimer is not drawn.
    expect(shell).not.toContain('{ex.disclaimer}');
  });
  it('carries the hooks, and a high-priority item is a ringed amber light, never amber words', () => {
    for (const c of ['vd-extract"', 'vd-extract-flag', 'vd-extract-row', 'data-priority']) expect(shell).toContain(c);
    expect(CSS).toContain('.vd-extract-row[data-priority="high"]::before{ background:var(--neu-status-needs);');
    expect(CSS).toContain('var(--neu-c-led-warn-ring');
    expect(CSS).toContain('.vd-extract-row{');
  });
});

describe('both blocks follow the rules', () => {
  it('words stay ink (no status colour on words), tokens only, scoped, no gradients', () => {
    expect(body).not.toMatch(/color:\s*var\(--(warn|neu-status-needs)\)/);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
    for (const m of body.matchAll(/([^{}]+)\{/g)) for (const one of m[1].split(',').map((x) => x.trim()).filter(Boolean)) expect(one.startsWith('[data-neu]')).toBe(true);
    expect(body).not.toContain(':is(');
  });
});
