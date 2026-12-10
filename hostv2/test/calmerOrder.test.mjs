// ─── A CALMER ORDER (owner YES 12/10/2026, canvas Light-WM2) ───
// Source-reading: the offer is its own key beside the runway (neu only, two or more slid), it opens a sheet kind,
// "Use this order" writes through patchEvent once (its generic Undo restores the old dates), "Keep my order" closes.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rd = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const SHELL = rd('src', 'HostShellV2.jsx');
const NEU = rd('src', 'neu.css');
const STYLES = rd('src', 'styles.css');

describe('A calmer order', () => {
  it('the offer is drawn only under the flag and only when two or more slid', () => {
    expect(SHELL).toMatch(/neuMode && r && r\.late >= 2/);
    expect(SHELL).toMatch(/data-calmer-open onClick=\{\(\) => setSheet\(\{ kind: 'calmer' \}\)\}/);
  });
  it('the sheet has its own kind and title', () => {
    expect(SHELL).toContain("sheet.kind === 'calmer' && (() => {");
    expect(SHELL).toContain("sheet.kind === 'calmer' ? 'A calmer order'");
  });
  it('"Use this order" is one patchEvent with every moved step, only when it fits', () => {
    const a = SHELL.indexOf("sheet.kind === 'calmer' && (() => {");
    const b = SHELL.indexOf("sheet.kind === 'rain' && (", a);
    const part = SHELL.slice(a, b);
    expect((part.match(/patchEvent\(/g) || []).length).toBe(1);
    expect(part).toContain('applyOrder(event.timeline, live.moves)');
    expect(part).toContain('!live.fits');
    expect(part).toMatch(/data-calmer-keep onClick=\{closeSheet\}/);
    expect(part).toContain('className="cta big"');
  });
  it('a shop step names its unbought lines and "about $X" from the list\'s own reader; no estimate, no clause', () => {
    const a = SHELL.indexOf("sheet.kind === 'calmer' && (() => {");
    const part = SHELL.slice(a, SHELL.indexOf("sheet.kind === 'rain' && (", a));
    expect(part).toContain('shopRunFor(event,');
    expect(part).toContain("run.estimate ? ' · about ' + formatMoney(run.estimate, { estimate: true }) : ''");
    expect(part).toContain('data-calm-today-detail');
    // nothing here prices a line itself
    expect(part).not.toMatch(/unitCostRange|shoppingLineCost|\.low|\.high/);
  });
  it('hidden off-flag; every neu rule is scoped, with no literal or gradient', () => {
    expect(STYLES).toContain('.pulse-calm, .calm-order{ display:none; }');
    const part = NEU.slice(NEU.indexOf('── A CALMER ORDER'));
    const sel = part.split('\n').filter((l) => l.includes('{') && !l.startsWith('@') && !l.startsWith(' ') && !l.startsWith('/*'));
    expect(sel.length).toBeGreaterThan(8);
    for (const l of sel) expect(l).toMatch(/^\[data-neu\]/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(/);
  });
});
