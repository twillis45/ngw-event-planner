// ─── THE PHONE'S SELECTED TAB IS ONE PRESSED PILL (owner 12/24/2026, "do the fixes and have opus and fable look at the nav bar for mobile") ───
// The source rules behind e2e/theTabBarSelectedIsOnePill.spec.mjs (which measures the render). Each is a relationship, not a pinned number:
//   1 every tab button marks itself data-sel-own, so the generic selected recipe (slot + bar, neu-selected.css) never applies to it; the exception is listed
//   2 no sheet paints a shadow on a tab or its glyph (the old well round the glyph is gone), and the pill is the one ::before wearing --neu-sel-big
//   3 the pill's inset and the fade's layer are tokens (neuTokens.json), the inset is less than half the bar, nothing in the dock rules is a px literal
//   4 the fade is exactly the gap the dock reserve leaves above the tray (it ends in --neu-sp-gap), and the e2e measures that the last row of Your plan and The Day stops above it
//   5 the selected glyph is accentInk (clears 3:1 on the pill; light's now-blue was 2.1:1) and the labels are the note type, not a literal 11px
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const dock = read('src/neu-dock.css'), neu = read('src/neu.css'), states = read('src/neu-states.css'), jsx = read('src/HostShellV2.jsx');
const tokens = JSON.parse(read('src/neuTokens.json'));
const exceptions = JSON.parse(read('test/selectedExceptions.json')).exceptions;
const tabRules = (css) => css.split('\n').filter((l) => /\.shell-tab\b/.test(l) && !l.trim().startsWith('/*'));

describe('the selected tab is one pressed pill', () => {
  it('every tab button carries data-sel-own, and the exceptions list names .shell-tab, citing the owner ruling', () => {
    const m = jsx.match(/<button key=\{id\} type="button" className=\{'shell-tab'[^>]*>/);
    expect(m, 'the tab button markup is found').not.toBeNull();
    expect(m[0]).toMatch(/\sdata-sel-own(\s|>|=)/);
    const e = exceptions.find((x) => x.selector === '.shell-tab');
    expect(e, '.shell-tab stays an exception').toBeTruthy();
    expect(e.reason).toContain('12/24/2026');
  });
  it('no sheet gives a tab or its glyph a box-shadow of its own; the pill is the one ::before and wears --neu-sel-big', () => {
    for (const css of [neu, states]) for (const l of tabRules(css)) expect(l, l.slice(0, 80)).not.toMatch(/box-shadow/);
    expect(dock).toMatch(/\.shell-tab\.on::before\{[^}]*box-shadow:var\(--neu-sel-big\)/);
    expect(dock).toMatch(/\.shell-tab\.on::before\{[^}]*content:''/);
    expect(dock).not.toMatch(/\.shell-tab[^{]*\{[^}]*inset \d+px 0 0 0/);   // no left bar
  });
  it('the inset and the fade layer are tokens; the inset is under half the bar; the dock rules hold no px literal for either', () => {
    expect(tokens.size.dockPillInset).toBeGreaterThan(0);
    expect(tokens.size.dockPillInset * 2).toBeLessThan(tokens.size.dockH);
    expect(tokens.layer.dockFade).toBeGreaterThan(0);
    const block = dock.slice(dock.indexOf('/* THE SELECTED TAB IS ONE PRESSED PILL'), dock.indexOf('a browser with no backdrop blur'));
    const code = block.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).toContain('var(--neu-sz-dockPillInset)');
    expect(code).toContain('var(--neu-z-dockFade)');
    expect(code, 'no px / ms literal in the pill and fade rules').not.toMatch(/[:( ]-?(?:[1-9]\d*|\d*\.\d+)(px|rem|ms)\b/);
  });
  it('the fade is one gap tall, the same gap the dock reserve leaves above the tray', () => {
    const reserve = dock.match(/--neu-dock-reserve: calc\(([^;]*)\);/)[1];
    expect(reserve.trim().endsWith('+ var(--neu-sp-gap)')).toBe(true);
    // owner 12/26/2026 ("Approve the quiet iPad version"): 768 to 1023 upright is one pane and a menu button, so there is no second, wider reserve to hold
    expect(read('src/neu-vp-shell.css'), 'no dock is drawn at 768 and up').not.toMatch(/--neu-dock-reserve|> \.shell-tabs/);
    expect(dock).toMatch(/> \.shell-fade\{[^}]*height:var\(--neu-sp-gap\)/);
    expect(dock).toMatch(/> \.shell-fade\{[^}]*pointer-events:none/);
    expect(dock).toMatch(/> \.shell-fade\{[^}]*linear-gradient\(to top, var\(--neu-c-page\), transparent\)/);
    expect(jsx).toMatch(/className="shell-fade" data-shell-fade aria-hidden="true"/);
  });
  it('the selected glyph is accentInk and the labels are the note type', () => {
    expect(states).toMatch(/\.shell-tab\.on svg\{ color:var\(--neu-c-accent-ink\); \}/);
    expect(neu).toMatch(/\.shell-tab\{[^}]*font-size:var\(--neu-ty-note\)/);
    expect(neu).not.toMatch(/\.shell-tab\{[^}]*font-size:\d/);
    expect(neu).not.toMatch(/\.shell-tab svg\{[^}]*[;{ ](width|height|padding|border-radius):/);   // the glyph is its own 24px, no 46x34 well
  });
});
