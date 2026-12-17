// ─── THE STATUS WORDS HAVE ONE SOURCE (coordinator 12/15/2026: "ONE module owns the status vocabulary") ──────────────────────
// src/statusLegend.js owns the word, color name and note for needs-you / next / open / done. The plan-tile legend (planDoors.js
// PLAN_STATES) and the Calendar's key (CALENDAR_KEY) are both derived from it. This pins that: every status word either screen
// shows resolves to the same STATUS entry, and neither consumer restates one as a literal.
// Red-proof: change a word in STATUS and both assertions move; paste a literal 'needs you' into either consumer and the scan fails.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { STATUS, CALENDAR_KEY } from '../src/statusLegend.js';
import { PLAN_STATES, planLegendWords } from '../src/planDoors.js';

const PLAN_TO_STATUS = { now: 'needs', next: 'next', open: 'open', done: 'done' };
const text = (s) => s.word + (s.note ? ', ' + s.note : '');
const code = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

describe('status words: one table, two screens', () => {
  it('every status the plan legend shows is its STATUS entry, word, color and note', () => {
    for (const [state, key] of Object.entries(PLAN_TO_STATUS)) {
      const p = PLAN_STATES.find((x) => x.state === state);
      expect(p, 'plan legend has ' + state).toBeTruthy();
      const s = STATUS[key];
      expect(planLegendWords(p)).toBe(text(s));
      if (state !== 'next') expect(p.color).toBe(s.color);
    }
  });
  it('the Calendar key\'s late entry is the needs state plus its own qualifier "Late"', () => {
    const late = CALENDAR_KEY.find((k) => k.kind === 'late');
    expect(late.status).toBe('needs');
    expect(late.says).toBe(STATUS.needs.word.toLowerCase());
    expect(late.word).toBe('Late');
    for (const k of CALENDAR_KEY.filter((x) => x.status)) expect(STATUS[k.status], k.kind + ' names a real status').toBeTruthy();
  });
  it('neither consumer restates a status word as a literal', () => {
    for (const f of ['planDoors.js', 'CalendarSheet.jsx']) {
      const src = code(f);
      for (const w of ['Needs you', 'needs you', "'Open'", "'Done'", 'still to do', 'what the plan does next']) expect(src.includes(w), f + ' hard-codes ' + w).toBe(false);
    }
    // statusLegend.js: the table types the word once; CALENDAR_KEY reads it
    expect(code('statusLegend.js').match(/needs you/gi)).toHaveLength(1);
  });
});

// ─── THE HELPER WORD, ONE SOURCE (owner ruling 12/17/2026: "Confirmed" for helpers everywhere; "Covered" only for what-to-bring) ──
// helperWord() in lib/helperResponsibility.js owns the helper status words. The Space sheet read its own 'Covered' for a confirmed
// helper while the helpers page said "Confirmed". Red-proof: put 'Covered' back in NeuSpaceSheet's helper row and this fails.
import { helperWord } from '../../src/lib/helperResponsibility.js';
describe('helper status words: one table, two screens', () => {
  it('a confirmed helper reads Confirmed', () => {
    expect(helperWord('confirmed')).toBe('Confirmed');
  });
  it('the Space sheet\'s helper row takes its word from helperWord, with no literal of its own', () => {
    const src = code('NeuSpaceSheet.jsx');
    expect(src.includes('helperWord(')).toBe(true);
    const row = src.slice(src.indexOf('data-space-helpers'), src.indexOf('data-helper-add'));
    for (const w of ['Covered', 'Confirmed', 'Not confirmed', 'Brought it']) expect(row.includes("'" + w + "'"), 'helper row hard-codes ' + w).toBe(false);
  });
});
