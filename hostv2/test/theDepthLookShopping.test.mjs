// ─── THE SHOPPING LIST IN THE DEPTH LOOK (canvas SH1; owner 12/10/2026) ──────────────────────────────────────────────
// Behind ?neu=1: raised rows, a pressed bought row, one status light per row from real data (bought = done, needed
// soon or overdue = needs you), the pinned bar as a carved summary well. Source-reading test.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { shoppingLight, SOON_DAYS, buyLead } from '../src/shoppingLight.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const NEU = read('neu.css');
const SHELL = read('HostShellV2.jsx');
const block = NEU.slice(NEU.indexOf('THE SHOPPING LIST (canvas SH1'));

describe('each line lights on its own buy-by day (owner 12/10)', () => {
  it('reads the playbook lead, and only falls back when a line has none', () => {
    expect(buyLead({ buyAt: 'T-14d' })).toBe(14);
    expect(buyLead({ buyAt: 'T-1d' })).toBe(1);
    expect(buyLead({ buyAt: 'T0' })).toBe(0);
    expect(buyLead({})).toBe(SOON_DAYS);
    expect(shoppingLight({ id: 'w', buyAt: 'T-14d' }, false, 10)).toBe('needs');
    expect(shoppingLight({ id: 'b', buyAt: 'T-1d' }, false, 2)).toBe('idle');
    expect(shoppingLight({ id: 'b', buyAt: 'T-1d' }, false, 1)).toBe('needs');
  });
});

describe('the shopping light is data, not decoration', () => {
  const it1 = { id: 'a', item: 'Ribs' };
  it('bought is done, whatever the date', () => {
    expect(shoppingLight(it1, true, 30)).toBe('done');
    expect(shoppingLight(it1, true, null)).toBe('done');
  });
  it('not bought and close or past is needs-you; far off or unknown is unlit', () => {
    expect(shoppingLight(it1, false, SOON_DAYS)).toBe('needs');
    expect(shoppingLight(it1, false, -2)).toBe('needs');
    expect(shoppingLight(it1, false, SOON_DAYS + 1)).toBe('idle');
    expect(shoppingLight(it1, false, null)).toBe('idle');
  });
  it('a day-of line waits for the day; skipped and community-brought lines are unlit', () => {
    expect(shoppingLight({ ...it1, buyAt: 'day-of' }, false, 2)).toBe('idle');
    expect(shoppingLight({ ...it1, buyAt: 'day-of' }, false, 0)).toBe('needs');
    expect(shoppingLight({ ...it1, skipped: true }, false, 0)).toBe('idle');
    expect(shoppingLight({ ...it1, broughtByCommunity: true }, false, 0)).toBe('idle');
  });
  it('the row carries the light as data-light', () => {
    expect(SHELL).toContain('data-light={shoppingLight(it, got,');
  });
});

describe('the shopping list wears the depth look', () => {
  it('every selector is behind the flag', () => {
    const sel = block.split('\n').filter(l => l.startsWith('[') || l.startsWith('.'));
    expect(sel.length).toBeGreaterThan(8);
    for (const l of sel) for (const part of l.slice(0, l.indexOf('{')).split(',')) expect(part.trim()).toMatch(/^(\[data-neu\]|\.neu-)/);
    expect(block).not.toMatch(/:is\(/);
  });
  it('rows are raised, a bought row is pressed, the pinned bar is carved', () => {
    expect(block).toContain('.frow.food-row{ border-top:0; border-radius:18px; margin:0 0 8px; background:var(--neu-c-page); box-shadow:var(--neu-raise-sm); }');
    expect(block).toContain('.frow.food-row.got{ box-shadow:var(--neu-press); }');
    expect(block).toContain('.ftotal.sheet-foot{');
    expect(block).toMatch(/\.ftotal\.sheet-foot\{[^}]*box-shadow:var\(--neu-carve\)/);
  });
  it('lights read the status tokens; amber is a ringed light, never words', () => {
    expect(block).toMatch(/\[data-light="done"\] \.fcheck::before\{ background:var\(--neu-status-done\)/);
    expect(block).toMatch(/\[data-light="needs"\] \.fcheck::before\{ background:var\(--neu-status-needs\); box-shadow:0 0 0 2px/);
    expect(block).not.toMatch(/color:var\(--neu-status-needs\)/);
  });
  it('no colour literal and no gradient', () => {
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
