// ─── THE DAY AND THE CALENDAR ON AN IPAD OR A DESKTOP: the rules the build can't see (owner 12/12/2026) ──────────────
// The browser specs (e2e/theDayAtIpadAndDesktop, e2e/theCalendarAtIpadAndDesktop) prove behavior and measure the geometry. This pins what
// only the source shows: the stylesheet takes every size from the token file and nothing renders without the flag, the new components draw
// no mark of their own, every component is module-level, and the new screens are reached only behind ?neu=1 and only from 768px up.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(__dirname, '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const RAW = read('neu-vp-day.css');
const CSS = RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const BOARD = read('NeuVpDay.jsx');
const OFF = read('NeuScreenOff.jsx');
const DAY = read('DayPage.jsx');
const CAL = read('CalendarSheet.jsx');
const TOK = JSON.parse(read('neuTokens.json'));

// The rules with their @media wrappers taken off: the selector list in front of each declaration block.
const selectors = (css) => css.replace(/@media[^{]*\{/g, '').split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);

describe('the Day and the Calendar on an iPad or a desktop', () => {
  it('the stylesheet is imported once, behind the flag, with no literal colour', () => {
    expect(read('neu.css').split("@import './neu-vp-day.css';").length - 1).toBe(1);
    const sel = selectors(CSS);
    expect(sel.length).toBeGreaterThan(60);
    for (const s of sel) for (const part of s.split(',')) expect(part.trim(), part).toMatch(/^\[data-neu\]/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  });
  it('one source: no raw size but the 1px and 2px of an edge, and every token it names is in neuTokens.json', () => {
    const body = CSS.replace(/@media[^{]*\{/g, '{');
    const raw = [...body.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/g)].map((m) => m[1]).filter((n) => !['1', '2'].includes(n));
    expect(raw).toEqual([]);
    const group = { r: 'radius', ty: 'type', sp: 'space', sz: 'size' };
    for (const [, g, k] of CSS.matchAll(/--neu-(r|ty|sp|sz)-([A-Za-z]+)/g)) expect(TOK[group[g]], g + '-' + k).toHaveProperty(k);
  });
  it('the phone keeps its layout: what only a big screen shows is hidden until 768px, and the head, the dial and the key are not restyled under it', () => {
    expect(CSS).toContain('[data-neu] .neu-vp-stand, [data-neu] .neu-vp-enter, [data-neu] .neu-vp-day{ display:none; }');
    expect(CSS).toContain('[data-neu] .neu-off-wide{ display:none; }');
    // every rule on the head, the dial's key and the clock sits inside a min-width query
    const head = RAW.split('@media (min-width:768px){')[0];
    expect(head).not.toMatch(/\.neu-vp-top|\.neu-vp-main/);
  });
  it('the new components draw no mark of their own: no <svg>, no mark as a text character, no emoji', () => {
    for (const src of [BOARD, OFF]) {
      expect(src).not.toMatch(/<svg\b/);
      expect(src).not.toMatch(/[✓✔×✕⌫✎›‹▾▸⏎↵]/u);
      expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    for (const name of ['tick']) expect(BOARD).toContain('name="' + name + '"');
    expect(DAY).toContain('name="board"');
    expect(DAY).toContain('name="enter"');
  });
  it('every component is module-level, so a tick of the clock never remounts a screen', () => {
    for (const fn of ['NeuDayList', 'NeuBoard', 'Lane', 'DayLine']) expect(BOARD).toMatch(new RegExp('^(?:export )?function ' + fn + '\\(', 'm'));
    expect(OFF).toMatch(/^function PlanFace\(/m);
    expect(CAL).toMatch(/^function Plate\(/m);
    expect(CAL).toMatch(/^function Cols\(/m);
    expect(CAL).toMatch(/^function useWide\(/m);
  });
  it('they are reached only behind ?neu=1: the stage only on the live day or an opened morning moment (owner 12/30/2026), the plan face only on a tablet before the day, the plates only wide', () => {
    expect(DAY).toContain('if (!neuLive && !neuOpened) return (<>{eyebrowEl}{clockEl}</>);');
    expect(DAY).toContain('window.innerWidth < 768) return null;');
    expect(DAY).toContain('if (typeof window === \'undefined\' || window.innerWidth < 1024) return;');
    expect(CAL).toContain('<Cols on={neuCal && wide}>');
    expect(CAL).toContain('const view = neuCal && wide ? \'month\' : viewPick;');
  });
  it('Screen off and the board never vibrate or sound', () => {
    for (const src of [BOARD, OFF]) { expect(src).not.toMatch(/buzz\(|navigator\.vibrate|new Audio|AudioContext/); }
    expect(TOK.haptic.$comment).toMatch(/Never on Screen off/);
  });
});
