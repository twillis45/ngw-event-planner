// BATCH 3, "Dates and day times" (GAP-RANK.md, 12/30/2026). One rule for days
// left (lib/dates daysUntil) and one for ordering the day (playbookRunOfShow).
import * as pb from '../lib/playbooks/index';
import * as drafts from '../lib/doItForMe';
import { proposeReplyBy, REPLY_MIN_DAYS } from '../lib/replyBy';
import { calendarItems } from '../lib/planCalendar';
import { checklistPhases, stepDateText } from '../lib/checklistPhases';
import { daysUntil } from '../lib/dates';

const NOW = new Date('2026-12-30T12:00:00');
const TODAY = '2026-12-30';
beforeAll(() => { jest.useFakeTimers('modern').setSystemTime(NOW); });
afterAll(() => { jest.useRealTimers(); });

const mk = (type, more = {}) => ({ id: 'e', type, name: type, recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count', date: '2027-06-12', startTime: '15:00', startTimeSource: 'host', foodChoices: {}, guests: [], vendors: [], tasks: [], venue: 'Home', venueKind: 'home', venueCity: 'Denver', venueState: 'CO', createdAt: NOW.toISOString(), ...more });
const withSteps = (e) => ({ ...e, timeline: pb.playbookChecklist(e, NOW).map((t) => ({ ...t, done: false })) });
const day = (type, more) => pb.effectiveRos(mk(type, more));
const at = (rows, re) => rows.findIndex((r) => re.test(r.segment));

describe('3.4 one reply-by rule', () => {
  const days = (e) => { const p = proposeReplyBy(e, NOW); return p.iso ? daysUntil(p.iso, NOW) : null; };
  test('a suggestion is never sooner than a week, party or trip', () => {
    for (const type of ['Birthday', 'Repast', 'Group Trip']) {
      for (const date of ['2027-01-07', '2027-01-10', '2027-01-16', '2027-01-21', '2027-02-10']) {
        const n = days(mk(type, { date, isDestination: type === 'Group Trip' }));
        if (n != null) expect([type, date, n >= REPLY_MIN_DAYS]).toEqual([type, date, true]);
      }
    }
  });
  test('a party 11 days out is not asked for tomorrow', () => {
    expect(days(mk('Birthday', { date: '2027-01-10' }))).toBe(REPLY_MIN_DAYS);
  });
  test('a trip asks before the fares climb, not 10 days before', () => {
    const p = proposeReplyBy(mk('Group Trip', { date: '2027-06-10', isDestination: true }), NOW);
    expect(daysUntil('2027-06-10', new Date(p.iso + 'T12:00:00'))).toBeGreaterThan(21);
    expect(p.why).toMatch(/flights/);
  });
});

describe('3.5 and 3.6 steps the plan was too late for are today', () => {
  const wedding = () => withSteps(mk('Wedding'));
  test('the calendar dates none of them before today, and today lists them', () => {
    const items = calendarItems(wedding(), NOW).items.filter((i) => i.dueNow);
    expect(items.length).toBeGreaterThan(0);
    expect([...new Set(items.map((i) => i.date))]).toEqual([TODAY]);
  });
  test('the checklist clamps them to today too', () => {
    const e = wedding();
    const rows = checklistPhases(e, e.timeline.map((t, i) => ({ t, i })), NOW).flatMap((p) => p.rows);
    const early = rows.filter((r) => r.dueIn < 0);
    expect(early.length).toBeGreaterThan(0);
    expect([...new Set(early.map((r) => stepDateText(r.due, NOW)))]).toEqual([stepDateText(NOW, NOW)]);
  });
  test('a date in another year says its year', () => {
    expect(stepDateText(new Date('2027-06-12T12:00:00'), NOW)).toMatch(/2027/);
    expect(stepDateText(NOW, NOW)).not.toMatch(/2026/);
  });
});

describe('3.s10 a trip with its dates is not asked for date ranges', () => {
  test('the calendar shows the step done', () => {
    const e = withSteps(mk('Group Trip', { isDestination: true, endDate: '2027-06-14' }));
    const row = calendarItems(e, NOW).items.find((i) => /date ranges/.test(i.label));
    expect(!row || row.done).toBe(true);
  });
});

describe('2.8 and 2.7 two days out: still possible, and too late', () => {
  const soon = (type) => withSteps(mk(type, { date: '2027-01-01' }));
  const phases = (e) => checklistPhases(e, e.timeline.map((t, i) => ({ t, i })), NOW);
  test('the two groups are there, and the late one says what to do instead', () => {
    const p = phases(soon('Wedding'));
    expect(p.slice(0, 2).map((x) => x.label)).toEqual(['Still possible · do now', 'Too late · do this instead']);
    expect(p[1].rows.map((r) => r.t.task).join(' ')).not.toMatch(/a year out|wks out/);
  });
  test('the frozen turkey step gives the other way', () => {
    const t = soon('Thanksgiving Hosting').timeline.map((r) => r.task).join(' | ');
    expect(t).not.toMatch(/Move the frozen turkey/);
    expect(t).toMatch(/cold water/);
  });
  test('with time left, the step reads as written and there is no split', () => {
    const e = withSteps(mk('Thanksgiving Hosting', { date: '2027-01-20' }));
    expect(e.timeline.map((r) => r.task).join(' ')).toMatch(/Move the frozen turkey/);
    expect(phases(e).map((x) => x.label).join()).not.toMatch(/Too late|Still possible/);
  });
});

describe('J7 a date that has passed', () => {
  test.each(['draftInvite', 'draftGuestBrief', 'draftRsvpChase'])('%s asks nobody to come', (fn) => {
    const body = drafts[fn](mk('Birthday', { date: '2026-06-12' }), { name: 'Sam' }).body;
    expect(body).not.toMatch(/hope you can make it|let us know if you can|love to have you|running late/i);
    expect(body).toMatch(/passed/);
  });
});

describe('2.5 midnight', () => {
  test.each(['18:00', '19:00', '20:00', '21:00', '22:00'])('a %s start counts down at 12:00 AM', (start) => {
    const rows = day("New Year's Eve Party", { date: '2027-12-31', startTime: start });
    const mid = at(rows, /^Midnight: the count/);
    expect(rows[mid].time).toBe('00:00');
    expect(at(rows, /^The gather cue/)).toBeLessThan(mid);
    expect(rows.map((r) => r.segment).join(' ')).not.toMatch(/default/);
  });
});

describe('4.10 an 8 AM party', () => {
  test.each(['Thanksgiving Hosting', 'Birthday', 'Conference'])('%s: nothing before 5 AM, the early jobs are the night before', (type) => {
    const rows = day(type, { startTime: '08:00' });
    expect(rows.filter((r) => r.time && r.time < '05:00')).toEqual([]);
    const night = rows.filter((r) => r.rel === 'The night before');
    expect(rows.slice(0, night.length)).toEqual(night);
  });
  test('something does move', () => {
    expect(day('Conference', { startTime: '08:00' }).some((r) => r.rel === 'The night before')).toBe(true);
  });
});

describe('2.6 pack-up after the program', () => {
  test.each([['Conference', /^Tear down/, /Reception/], ['Board Meeting', /^Collect \+ secure/, /^Adjourn/], ['Client Dinner', /^Write up/, /^Close the evening/], ['Surprise Proposal', /^Pack down/, /^Photos/], ['Team Retreat', /^Settle the venue/, /^Dinner together/]])('%s', (type, pack, last) => {
    const rows = day(type);
    expect(at(rows, pack)).toBeGreaterThan(at(rows, last));
  });
});

describe('2.15 one timed list for a work event', () => {
  const rows = () => day('Team Retreat', { endDate: '2027-06-14' });
  test('day 1 is not said twice', () => {
    expect(rows().filter((r) => r.day === 1 && !r.time)).toEqual([]);
    expect(rows().some((r) => r.day === 2)).toBe(true);
  });
  test('no work row says a time of day its clock can contradict', () => {
    for (const type of ['Conference', 'Team Retreat']) {
      expect(day(type).filter((r) => r.time && /morning|afternoon|^Lunch/i.test(r.segment))).toEqual([]);
    }
  });
});

describe('2.16 a moment is said once', () => {
  const MOMENTS = [/say grace|^Blessing/i, /^last call/i, /^(set out food|food out)/i, /^decor(ate)?\b/i];
  test.each(pb.ALL_PLAYBOOKS.map((p) => p.type))('%s', (type) => {
    const rows = day(type);
    for (const re of MOMENTS) expect([String(re), rows.filter((r) => re.test(r.segment)).length <= 1]).toEqual([String(re), true]);
  });
});

describe('2.8 the list the app saves keeps what makes a step too late', () => {
  test('a plan made from a sentence two days out has the too-late group', () => {
    const { parseSmartEventText } = require('../lib/smartParseEvent');
    const { eventFromSentence } = require('../lib/eventFromSentence');
    const text = 'Thanksgiving dinner for 12 at home';
    const e = { ...eventFromSentence({ text, parsed: parseSmartEventText(text, { now: NOW }), said: {}, id: 'e', rsvpCode: 'r', now: NOW }), date: '2027-01-01' };
    const { storedStep } = require('../lib/checklistReconcile');
    const saved = { ...e, timeline: pb.playbookChecklist(e, NOW).map(storedStep) };
    const labels = checklistPhases(saved, saved.timeline.map((t, i) => ({ t, i })), NOW).map((x) => x.label);
    expect(labels).toContain('Too late · do this instead');
  });
  test('both writers of a new list save it through the one shape', () => {
    const fs = require('fs'); const path = require('path');
    for (const f of ['lib/eventFromSentence.js', '../hostv2/src/HostShellV2.jsx']) {
      expect([f, /\.map\(storedStep\)/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))]).toEqual([f, true]);
    }
  });
});
