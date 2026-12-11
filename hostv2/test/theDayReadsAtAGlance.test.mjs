// ─── THE DAY READS AT A GLANCE (owner 12/11/2026 04:38–04:40 AM, light theme) ────────
// The dial's words read in light, the time field says what it is, the weather fits one line, the finished list
// folds, the screen has real choices, the eve's run-through lives on Next step, and + New plan leads her plans.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { wxShort } from '../src/neuMode.js';

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');

describe('the weather in one line', () => {
  it('only trims the forecast line, never adds to it', () => {
    expect(wxShort('Clear sky · 36°–50°F · 0% chance of rain or snow')).toBe('Clear sky · 36–50° · Dry');
    expect(wxShort('Light rain · 41°–44°F · 80% chance of rain or snow')).toBe('Light rain · 41–44° · 80% rain');
    expect(wxShort('Clouds · 50°F')).toBe('Clouds · 50°');
    expect(wxShort('')).toBe('');
  });
  it('is what the depth look shows, with the full line kept as its title', () => {
    expect(read('HostShellV2.jsx')).toContain('title={w.line}>{title ? <b>{title}</b> : null}{wxShort(w.line)}');
  });
});

describe('The Day in light', () => {
  it('draws the dial glass with the dark tokens so white words read in both themes', () => {
    expect(read('neu-dial.css')).toContain('var(--neu-d-sh-deep) 70%, var(--neu-d-page)');
  });
  it('names the time field', () => {
    expect(read('DayPage.jsx')).toContain('htmlFor="ros-cue-time" className="neu-day-time-lbl">This step starts');
  });
  it('folds the finished list with the caret key', () => {
    expect(read('DayPage.jsx')).toContain('data-neu-day-fold');
  });
  it('offers only what the phone can do with the screen', () => {
    const d = read('DayPage.jsx');
    for (const k of ['data-neu-screen-off-key', 'data-neu-auto-clock', 'data-neu-keep-awake']) expect(d).toContain(k);
    expect(d).toContain('disabled={!canWake}');
  });
});

describe('one place for each thing', () => {
  it('puts the eve run-through and the vendor sweep on Next step in the depth look', () => {
    const s = read('HostShellV2.jsx');
    expect(s).toContain("{dayBefore && dayBefore.applicable && (!neuMode || planView === 'next') && (");
    expect(s).toContain("{sweepWindow && (!neuMode || planView === 'next') && reconfirmedN === reconfirmables.length && (");
  });
  it('leads the plans with + New plan and sorts them soonest first in the depth look', () => {
    const p = read('PlanSwitcherSheet.jsx');
    expect(p).toContain('{floatOn && shellOn && newKey}');
    expect(p).toContain('const ownList = floatOn ? [...ownBase].sort(byWhen) : ownBase;');
  });
});
