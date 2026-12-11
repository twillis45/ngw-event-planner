// ─── THE STOCK TILES ARE WEB-SIZED, NAMED FOR THEIR SOURCE, AND USED ─────────
// Nineteen pre-rendered (six approved, thirteen palette stocks) JPEG tiles (hostv2/src/assets/stocks; docs/STOCKS.md) are the
// stocks' textured grounds. Each stays well under 400 KB (a guest's phone loads
// the ONE tile its invite wears, never the others), carries its source, license
// and generation params in its name, and is drawn by styles.css under the paper's
// own flat color. The drawing is measured in e2e/aStockIsDrawnFromItsTile.spec.mjs.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INVITE_STOCKS } from '../../src/lib/inviteTone.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, '../src/assets/stocks');
const css = fs.readFileSync(path.join(here, '../src/styles.css'), 'utf8');
const files = fs.readdirSync(dir).filter((f) => /\.jpg$/.test(f));

describe('the stock tiles', () => {
  it('one JPEG per stock (six approved and thirteen palette stocks)', () => {
    expect(files.map((f) => f.split('__')[0]).sort()).toEqual(INVITE_STOCKS.map((s) => s.key).sort());
  });
  it('each is well under 400 KB, named for its source, license and params', () => {
    files.forEach((f) => {
      expect(fs.statSync(path.join(dir, f)).size).toBeLessThan(400 * 1024);   // the palette stocks are held to the six's own ceiling below
      expect(f).toMatch(/^[a-z-]+__(polyhaven|ambientcg)-[A-Za-z0-9_]+_cc0__.+__\d+(x\d+)?px_q\d+\.jpg$/);
    });
  });
  it('every palette stock tile stays under 320 KB (a paper one under 80 KB) and the thirteen total about 2.1 MB (a guest loads one)', () => {
    const mine = files.filter((f) => INVITE_STOCKS.some((s) => s.palette && f.startsWith(s.key + '__')));
    expect(mine).toHaveLength(13);
    mine.forEach((f) => expect(fs.statSync(path.join(dir, f)).size).toBeLessThan(f.startsWith('heavy-') ? 80 * 1024 : 320 * 1024));
    const total = mine.reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
    console.log('palette stock tile bytes:', total);
    expect(total).toBeLessThan(2.4 * 1024 * 1024);
  });
  it('the stylesheet draws each stock from its own tile', () => {
    files.forEach((f) => expect(css).toContain(`./assets/stocks/${f}`));
    INVITE_STOCKS.forEach((s) => expect(css).toContain(`[data-paper="${s.key}"]`));
  });
  it('no tile is drawn with a blend mode (the invite-grain-no-blend rule: a blend makes the copy lose its smoothing)', () => {
    const block = css.slice(css.indexOf('THE STOCKS (owner-approved'), css.indexOf('THE SMALL TITLE (UX_12'));
    expect(block.length).toBeGreaterThan(500);
    expect(block).not.toMatch(/mix-blend-mode|background-blend-mode/);
  });
});
