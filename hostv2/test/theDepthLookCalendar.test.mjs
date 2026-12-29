// ─── THE CALENDAR IN THE DEPTH LOOK (owner screenshot 12/9/2026 13:09: "collapse"; "red looks weird") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { railLayout, railBeads } from '../src/neuMode.js';

const SRC = path.join(__dirname, '..', 'src');
const sect = (css, head) => { const a = css.indexOf(head); const b = css.indexOf('/* ── ', a + head.length); return css.slice(a, b < 0 ? undefined : b); };
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const CAL = fs.readFileSync(path.join(SRC, 'CalendarSheet.jsx'), 'utf8');
const part = sect(NEU, '── THE CALENDAR (owner screenshot');

describe('the calendar in the depth look', () => {
  it('every rule is behind the flag; no literal, gradient or accent', () => {
    const sel = part.split('\n').filter(l => l.includes('{') && !l.startsWith('@') && !l.startsWith(' '));
    expect(sel.length).toBeGreaterThan(8);
    for (const l of sel) expect(l).toMatch(/^(\[data-neu\]|\.neu-)/);
    expect(part).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|gradient\(|accent/);
  });
  it('Late folds behind the flag only, open when short; the default keeps its list', () => {
    expect(CAL).toContain("const neuCal = neuOn(typeof window !== 'undefined' ? window.location.search : '');");
    expect(CAL).toContain('aria-expanded={lateShown} data-cal-late-fold');
    expect(CAL).toContain('{(!neuCal || lateShown) && <ul className="cal-items">');
    expect(CAL).toContain('const lateShown = lateOpen ?? late.length <= LATE_SHOWN;');
    expect(CAL).toContain('const late = useMemo(() => lateItems(items, today), [items, today]);');
    expect(CAL).not.toMatch(/Past due|Overdue|Catch up/);
  });
  it('the rail reads like canvas CA1: sized by its beads, one late count, no big headline', () => {
    const RAIL = fs.readFileSync(path.join(SRC, 'NeuCalendarRail.jsx'), 'utf8');
    const MODE = fs.readFileSync(path.join(SRC, 'neuMode.js'), 'utf8');
    expect(RAIL).toContain('style={{ height: H }}');
    expect(RAIL).toContain('onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}');
    // The knob's tick no longer calls navigator.vibrate(5) itself: since 12/11/2026 every haptic goes through the one switch in
    // Look & sound (neuPress.buzz) at a band you can feel. The pin follows that: the rail imports buzz and ticks with the select band.
    expect(RAIL).toContain("import { buzz } from './neuPress.js';");
    expect(RAIL).toContain('buzz(VIBE_BANDS.select)');
    expect(RAIL).not.toContain('navigator.vibrate');
    expect(RAIL.indexOf('useState(null)')).toBeLessThan(RAIL.indexOf('return null'));
    // the one reader of late sits beside the flag (12/29/2026); neuMode only passes it on and keeps no filter of its own
    const PLAN = fs.readFileSync(path.join(SRC, '..', '..', 'src', 'lib', 'planCalendar.js'), 'utf8');
    expect(PLAN).toContain("typeof i.overdue === 'boolean' ? i.overdue : !!today && i.date < today");
    expect(MODE).toContain('export { lateItems };');
    expect(MODE).not.toMatch(/\.overdue\b/);
    expect(CAL).toContain("'cal-headline' + (neuCal ? ' neu-cal-head' : '')");
    expect(part).toContain('.neu-cal-head{ display:none; }');
    expect(part).toContain('[data-neu] .neu-rail-late::before{');
  });
  it('late dates are ink with one LED; the picked view is a raised key in a well', () => {
    expect(part).toContain('[data-neu] .cal-item.is-late .cal-tag{ color:var(--neu-c-ink2); }');
    expect(part).toContain('[data-neu] .neu-late-fold::before{');
    expect(part).toContain('[data-neu][data-neu][data-neu] .cal-toggle .mini.on{ background:var(--neu-c-page); color:var(--neu-c-ink); box-shadow:var(--neu-raise-sm); font-weight:700; }');
  });
  it('rail rows never overlap, and the rail is as tall as they need', () => {
    const beads = [{ t: 0 }, { t: 0.1 }, { t: 0.12 }, { t: 1 }];
    const { ys, H } = railLayout(beads);
    for (let k = 1; k < ys.length; k++) expect(ys[k] - ys[k - 1]).toBeGreaterThanOrEqual(64);
    expect(H).toBeGreaterThanOrEqual(ys[ys.length - 1]);
  });
  it("CA1's words: a quiet today names the next day; the day counts its own steps", () => {
    const RAIL = fs.readFileSync(path.join(SRC, 'NeuCalendarRail.jsx'), 'utf8');
    expect(RAIL).toContain("'Nothing due today — next is ' + (d === 1 ? 'tomorrow' : dayName(nextOpen.date, { weekday: 'long' }))");
    expect(RAIL).toContain("`${b.count} step${b.count === 1 ? '' : 's'} on the day`");
    const b = railBeads([{ date: '2026-12-10', kind: 'task', label: 'A' }, { date: '2026-12-12', kind: 'task', label: 'B' }, { date: '2026-12-12', kind: 'task', label: 'C', done: true }], '2026-12-09', '2026-12-12');
    expect(b.find((x) => x.kind === 'day').count).toBe(1);
    // 12/15/2026 19:38 (owner): "a word beside the plus: an icon alone does not say what it adds", so the button reads
    // "+ Add a date" in both modes; the depth look only restyles it (.neu-cal-add in neu.css), it no longer shortens it to "+".
    expect(CAL).toContain("className={'mini' + (neuCal ? ' neu-cal-add' : '')} data-cal-add aria-label=\"Add a date\" onClick={() => setAdding(true)}>+ Add a date</button>");
    expect(CAL).not.toContain("{neuCal ? '+' : '+ Add a date'}");
  });
});
