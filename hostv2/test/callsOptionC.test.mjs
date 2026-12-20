// CALLS TO MAKE, OPTION C (owner 12/17/2026, "Build option C"): the call in front of you is a card whose lit key settles it, and every open call
// is a row with its WHOLE name and ONE status line. The browser half (measured numbers, dark and light, 390 / 820 / 1440) is
// e2e/callsOptionC.spec.mjs. This half pins what a reader of the source can check: the one status reader, the tokens, and that the old
// ellipsizing key strip is gone. Red-proof: run it against 7309fd0f6 (the strip and "Was due 11 days ago." with its period) and watch it fail.
import { describe, it, expect } from 'vitest';
import { playbookChecklist, stepCalls } from '@app/lib/playbooks';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { callDueLine, callStatusLine, leadFirst } from '../src/NeuCalls.jsx';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const TOK = JSON.parse(read('neuTokens.json'));

describe('a call row says its lateness once, in one line', () => {
  it('joins how late and how costly with a middle dot, no stray period', () => {
    expect(callDueLine({ status: 'overdue', daysOut: -11, reversibility: 'costly' })).toBe('11 days late · costly to change');
    expect(callDueLine({ status: 'overdue', daysOut: -1 })).toBe('1 day late');
    expect(callDueLine({ status: 'overdue', daysOut: -90 })).toBe('Late');
    expect(callDueLine({ status: 'open', reversibility: 'locked' })).toBe('Costly to change');
    expect(callDueLine({ status: 'open' })).toBe('');
  });
  it('falls back to what the call waits on, and says nothing when it has nothing', () => {
    expect(callStatusLine({ status: 'open', because: 'Waiting on who is running the grill' })).toBe('Waiting on who is running the grill');
    expect(callStatusLine({ status: 'open', because: 'Waiting on who is running the grill.' }), 'one style: no trailing period').toBe('Waiting on who is running the grill');
    expect(callStatusLine({ status: 'overdue', daysOut: -7, because: 'Was due 7 days ago.' })).toBe('7 days late');
    expect(callStatusLine({ status: 'open' })).toBe('');
    expect(callStatusLine(null)).toBe('');
  });
});

describe('the old key strip is gone and the rows are tokened', () => {
  const css = read('neu-calls-ck.css') + read('neu-vp-bxa.css');
  const jsx = read('NeuCalls.jsx');
  it('no chip strip, no pair of plates for Calls', () => {
    expect(css).not.toMatch(/neu-calls-chip/);
    expect(jsx).not.toMatch(/neu-calls-chip|BxPair|BxPane|neu-calls-foot|See every other call/);
  });
  it('a row wraps its whole name: no ellipsis and no nowrap on the row or its name', () => {
    const rule = (sel) => (css.match(new RegExp(sel.replace(/[.[\]]/g, '\\$&') + '\\s*\\{[^}]*\\}', 'g')) || []).join('\n');
    for (const sel of ['.neu-calls-row', '.neu-calls-rn', '.neu-calls-rn b', '.neu-calls-rn small']) expect(rule(sel), sel).not.toMatch(/text-overflow|nowrap/);
  });
  it('a row is at least 52 tall and the list column is 360, both from neuTokens', () => {
    expect(TOK.size.callRow).toBeGreaterThanOrEqual(52);
    expect(TOK.size.callsSide).toBe(360);
    expect(css).toMatch(/min-height:var\(--neu-sz-callRow\)/);
    expect(css).toMatch(/var\(--neu-sz-callsSide\)/);
  });
  it('the two columns start at 1280 and everything stacks under it', () => {
    expect(css).toMatch(/@media \(min-width:1280px\)/);
    expect(css).toMatch(/@media \(max-width:1279px\)/);
  });
  it('the card has one lit key and no status line of its own', () => {
    expect(jsx).toMatch(/neu-af-cta neu-calls-go/);
    expect(jsx).not.toMatch(/neu-calls-due/);
    expect(jsx).not.toMatch(/is-lit/);
  });
  it('tapping an answer only chooses it; the key settles', () => {
    expect(jsx).toMatch(/onClick=\{\(\) => onChoose\(o\.value\)\}/);
    expect(jsx).not.toMatch(/a\.decide\(nd, o\.value\)/);
    expect(jsx).toMatch(/'Go with our pick' : 'Go with this one'/);
  });
});

// THE LEAD CALL IS THE FIRST ROW (owner 12/17/2026): the list is the card's lead call first, then the board's order, from the one lead the page picks.
describe('the open list leads with the card\'s call', () => {
  const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  it('puts the lead first and keeps the rest in the board\'s order', () => {
    expect(leadFirst(rows, rows[2]).map((r) => r.id)).toEqual(['c', 'a', 'b', 'd']);
    expect(leadFirst(rows, rows[0]).map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('matches the lead by id, so a copy of the row still leads', () => {
    expect(leadFirst(rows, { id: 'd' }).map((r) => r.id)).toEqual(['d', 'a', 'b', 'c']);
  });
  it('leaves the board\'s order alone with no lead or one that is not in the list', () => {
    expect(leadFirst(rows, null).map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(leadFirst(rows, { id: 'zz' }).map((r) => r.id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('is taken from the lead the page picks, never from the tapped row', () => {
    expect(read('NeuCalls.jsx')).toMatch(/leadFirst\(list\.filter\(isCall\), leadRow\)/);
  });
});

// ONE LABEL FUNCTION (coordinator, 12/18/2026): a call's "N days late" is taskDueLabel's own words, not a second wording of the same fact.
import { playbookDecisionBoard } from '@app/lib/playbooks';
import { taskDueLabel } from '@app/lib/taskLead';
import { localISO } from '@app/lib/dates';
describe('a call row and its step say the same lateness', () => {
  const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return localISO(d); };
  it('on a plan made long ago, the answered call reads exactly what its step reads', () => {
    const ev = { id: 'cdl', name: 'Day Party', type: 'Day Party', date: day(10), guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
      venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host', totalBudget: 800, budget: [], vendors: [], createdAt: day(-60) + 'T09:00:00' };
    ev.timeline = (playbookChecklist(ev) || []).map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false }));
    const late = (playbookDecisionBoard(ev).open || []).filter((d) => !/^f-/.test(d.id) && d.status === 'overdue');
    expect(late.length).toBeGreaterThan(0);
    let checked = 0;
    for (const row of late) {
      const step = ev.timeline.find((t) => stepCalls(ev, t).includes(row.id));
      if (!step) continue;
      expect(callDueLine({ ...row, reversibility: null }).toLowerCase()).toBe(taskDueLabel(step, ev).toLowerCase());
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
  });
});
