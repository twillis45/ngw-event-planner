// The shopping rework, 12/10/2026 (owner: "getting a little overwhelming. Rework."): behind ?neu=1 the list is flat
// rows under one control row and a store tray, and an opened item is a sheet (canvas SH1 / SH3), never inline.
// Flag off, the list is the old one. Source-reading, like the other depth-look tests.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const SHELL = fs.readFileSync(path.join(SRC, 'HostShellV2.jsx'), 'utf8');
const SHEET = fs.readFileSync(path.join(SRC, 'NeuItemSheet.jsx'), 'utf8');
const CSS = fs.readFileSync(path.join(SRC, 'neu-shop.css'), 'utf8');
const between = (a, b) => { const i = SHELL.indexOf(a); const j = SHELL.indexOf(b, i); expect(i, a).toBeGreaterThan(-1); expect(j, b).toBeGreaterThan(i); return SHELL.slice(i, j); };

describe('SH1: the list under the depth look', () => {
  it('has no group bar, no "Check off all", and no walk-in sentence behind the flag; the old ones stay off it', () => {
    expect(SHELL).toMatch(/\{neuMode \? null : <div className=\{'fg-track'/);
    expect(SHELL).toMatch(/isOpen && gActive\.length > 0 && !neuMode \?/);
    expect(SHELL).toMatch(/\{neuMode \? null : <p className="grounding"[^>]*>\s*\{runLeft\.length === 0/);
    expect(SHELL).toContain('Check off all');          // the flag-off list (and the part feature map) still has it
    expect(SHELL).toContain('walk in expecting about');
  });
  it('keeps the store heading and its "N of M"', () => {
    expect(SHELL).toContain('className="neu-store-head" data-store-head');
    expect(SHELL).toMatch(/nsh-count">\{rc\.bought\} of \{rc\.total\}/);
  });
  it('is ONE price control (no "Prices: typical" line, no second button) and the store choice is a tray', () => {
    const ctl = between('className="neu-shop-ctl"', '</div>');
    expect(ctl).toContain('Typical prices');
    expect(ctl).toContain('data-price-change');
    expect(ctl).not.toContain('Check a store near you');
    expect(SHELL).toMatch(/isStorePricesConfigured\(\) && !neuMode && \(\s*<div className="shop-line shop-prices"/);
    expect(SHELL).toMatch(/\{!neuMode && \(stores\.length > 1 \|\| priceStore\) && \(\(\) => \{/);   // "I'm at" is the flag-off form
    const tray = between('className="neu-tray-seg"', '})()}');
    expect(tray).toContain('data-store-pick');
    expect(tray).toContain('role="radiogroup"');
    expect(tray).toContain('setShopStore(key)');
    expect(tray).not.toMatch(/I’m at/);
  });
});

describe('SH3: an opened line is a sheet, never inline', () => {
  it('opens as a portal into the open sheet under the flag, on a phone', () => {
    expect(SHELL).toContain('const neuSheet = neuMode && opened && !inPane;');
    expect(SHELL).toMatch(/if \(!opened \|\| inPane \|\| neuSheet\) \{/);
    expect(SHELL).toMatch(/if \(!inPane && !neuSheet\) return rowEl;/);
    expect(SHELL).toMatch(/createPortal\(<NeuItemSheet title=\{name\} onDone=\{closeIt\} foot=\{foot\}>/);
    expect(SHELL).toContain("import { NeuItemSheet, NeuAmount } from './NeuItemSheet.jsx';");
  });
  const body = () => between('if (neuSheet) {', 'const openEl = (');
  it('reads in the SH3 order: amount, ONE where-from link, buy-it-at tray, keys, paid, plain rows, Skip / Got it', () => {
    const b = body();
    const at = (s) => { const i = b.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; };
    const order = ['data-fo-sec="amount"', 'Where this number came from', 'Buy it at', 'data-cost-ends', 'Low end', 'High end', 'What you paid · optional', 'Find it on Instacart', 'Or buy instead', 'nis-skip', 'nis-got'].map(at);
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(b.match(/Where this number came from/g)).toHaveLength(1);
    expect(b).not.toContain('Where the price came from');
    expect(b).toContain('Got it');
  });
  it('has no estimate card, no Price heading, no stepper in the list column', () => {
    const b = body();
    expect(b).not.toContain('className="plist"');
    expect(b).not.toContain('<h3>Price');
    expect(b).not.toMatch(/>Estimate</);
    expect(b).toContain('<NeuAmount');                 // the stepper lives behind the amount line's tap
  });
  it('shows each store\'s range only from the engine, and a plain tray otherwise', () => {
    const b = body();
    expect(b).toContain('channelRanges({ event, line: it, buyingAt');
    expect(b).toMatch(/rg \? <span className="nis-seg-r">/);
    expect(b).toMatch(/where\.length > 1 \?/);
  });
  it('shows the plain rows only when real: Instacart for a plan line, swaps only with swaps, Remove only on her own line', () => {
    const b = body();
    expect(b).toMatch(/!it\.added && !it\.broughtByCommunity \? \(\s*<button[^>]*data-item-instacart/);
    expect(b).toMatch(/\(alts\.length > 0 \|\| it\.swappedFrom\) \? \(\s*<details className="nis-swap"/);
    expect(b).toMatch(/it\.added \? \(\s*<button[^>]*nis-remove/);
  });
  it('moves "Check: halal" out of the title bar into a quiet line', () => {
    const b = body();
    expect(b).toMatch(/dietText \? <p className="nis-quiet" data-diet-quiet>/);
    expect(SHEET).not.toContain('dietText');
  });
  it('keeps every write the inline item had (paid, ends, back to the estimate, swap, store, skip, bought)', () => {
    const b = body();
    for (const s of ['commitPaid', 'setEnd(', 'Back to the estimate', 'foodWhere', 'foodSwap', 'foodSkip', 'foodQty', 'toggle()']) expect(b, s).toContain(s);
  });
});

describe('the sheet shell and its styles', () => {
  it('closes by Done, scrim, Escape and a swipe, and holds Tab', () => {
    expect(SHEET).toContain('useSwipeToClose(onDone');
    expect(SHEET).toContain("e.key === 'Escape'");
    expect(SHEET).toContain('onClick={onDone}');
    expect(SHEET).toContain("e.key !== 'Tab'");
    expect(SHEET).toContain('aria-modal="true"');
  });
  const rework = CSS.slice(CSS.lastIndexOf('/*', CSS.indexOf('REWORK 12/10/2026')));
  it('every selector starts with [data-neu] or .neu-, no :is(), no colour literals, no gradients', () => {
    const body = rework.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of body.matchAll(/([^{}@]+)\{/g)) {
      for (const part of m[1].split(',')) {
        const t = part.trim();
        if (!t || /^(media|from|to)\b/.test(t)) continue;
        expect(t, t).toMatch(/^(\[data-neu\]|\.neu-)/);
      }
    }
    expect(body).not.toMatch(/:is\(/);
    expect(body).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(body).not.toMatch(/gradient\(/);
  });
  it('the sheet rises with the receipt sheet\'s keyframes and stops under reduced motion', () => {
    expect(rework).toContain('animation:rs-rise 320ms');
    expect(rework).toMatch(/prefers-reduced-motion: reduce\)\{ \[data-neu\] \.nis-sheet\{ animation:none; \} \}/);
  });
  it('the focus rings and the lit LED use the tokens', () => {
    expect(rework).toContain('outline:2px solid var(--neu-c-focus)');
    expect(rework).toContain('.nis-led{ width:8px; height:8px; border-radius:50%; background:var(--neu-c-accent)');
  });
});
