// ─── SCREEN OFF (canvas 07 Screensaver; owner 12/9/2026 2:20 PM "keep installing screens") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { nextMoment } from '../src/neuMode.js';

const SRC = path.join(__dirname, '..', 'src');
const DAY = fs.readFileSync(path.join(SRC, 'DayPage.jsx'), 'utf8');
const OFF = fs.readFileSync(path.join(SRC, 'NeuScreenOff.jsx'), 'utf8');
const NEU = fs.readFileSync(path.join(SRC, 'neu.css'), 'utf8');
const THEME = fs.readFileSync(path.join(SRC, 'theme.js'), 'utf8');

const mins = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const ros = [{ time: '15:45', segment: 'First plates off the grill' }, { time: '10:00', segment: 'Bake the mac' }, { segment: 'Penciled' }];

describe('screen off', () => {
  it('names the moment after now, and the one it follows', () => {
    expect(nextMoment(ros, mins, mins('15:41'))).toMatchObject({ next: ros[0], nextMins: mins('15:45'), prevMins: mins('10:00') });
    expect(nextMoment(ros, mins, mins('16:00')).next).toBe(null);
    expect(nextMoment(ros, mins, -1).next).toBe(ros[1]);
  });
  // A STEP CHECKED OFF IS NEVER ANNOUNCED (12/26/2026): the face picked by the clock alone while The Day kept the ledger.
  it('skips a step already checked off, by The Day’s own done rule; the line still starts at the last moment gone by', () => {
    const day = [{ id: 'a', time: '12:00' }, { id: 'b', time: '12:30' }, { id: 'c', time: '13:00' }, { time: '14:00', done: true }, { id: 'e', time: '15:00' }];
    const at = mins('12:14');
    expect(nextMoment(day, mins, at, { b: true })).toEqual({ next: day[2], nextMins: mins('13:00'), prevMins: mins('12:00') });
    expect(nextMoment(day, mins, at, { b: true, c: true })).toMatchObject({ next: day[4], prevMins: mins('12:00') });   // a row's own done flag counts too
    expect(nextMoment(day, mins, -1, { a: true }).next).toBe(day[1]);                                                   // before the day as well
    expect(nextMoment(day, mins, at, { b: true, c: true, e: true }).next).toBe(null);
  });
  it('behind the flag only: a key under the dial, and on the day two quiet minutes', () => {
    expect(DAY).toContain("{neuDay && screenOff && <NeuScreenOff ros={ros} minsOf={cueMins} fmt12h={fmt12h} onWake={wake} live={!!liveDay} />}");
    expect(DAY).toContain('if (!neuDay || !liveDay || screenOff) return undefined;');
    expect(DAY).toContain('setTimeout(() => setScreenOff(true), 120000)');
  });
  it('before the day it never counts down from today’s clock', () => {
    expect(OFF).toContain("{live ? 'Next up' : 'On the day, first'}");
    expect(OFF).toContain('const left = live && next ? nextMins - nm : null;');
  });
  it('black in both themes, from the dark canvas tokens; it holds the screen awake where allowed', () => {
    expect(THEME).toContain("set('--neu-c-off', NEU_DARK.night);");
    expect(NEU).toContain('background:var(--neu-c-off); color:var(--neu-c-off-ink);');
    expect(OFF).toContain("navigator.wakeLock.request('screen')");
  });
});
