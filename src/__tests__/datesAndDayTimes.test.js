// BATCH 3, "Dates and day times" (GAP-RANK.md, 12/30/2026). One rule for days
// left (lib/dates daysUntil) and one for ordering the day (playbookRunOfShow).
import * as pb from '../lib/playbooks/index';
import * as drafts from '../lib/doItForMe';
import { proposeReplyBy, REPLY_MIN_DAYS } from '../lib/replyBy';
import { calendarItems, dayReminders } from '../lib/planCalendar';
import { checklistPhases, stepDateText } from '../lib/checklistPhases';
import { daysUntil } from '../lib/dates';
import { computeDayAlerts } from '../lib/dayAlerts';
import { deriveEventPhaseProgress } from '../lib/phaseProgress';
import { dayState } from '../lib/dayState';
import { vendorRosSlice } from '../lib/vendorBrief';
import { ridesDue, runningLate } from '../lib/dayOfEdits';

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

// Review F1-F3 (12/30/2026): only a job authored as safe the evening before may move; food and cooking keep their real time.
const SAFE_AHEAD = [
  'Board Meeting | Confirm quorum by reply', 'Client Dinner | Reconfirm the table', 'Elopement | Confirm the officiant', 'Game Night | Pull the games',
  'Gender Reveal | Re-confirm the method', 'Group Trip | Send the arrival plan', 'Surprise Proposal | Confirm the photographer',
];
describe('4.10 an 8 AM party', () => {
  const moved = (start) => pb.ALL_PLAYBOOKS.flatMap((p) => day(p.type, { startTime: start }).filter((r) => r.nightBefore).map((r) => `${p.type} | ${r.segment}`));
  test.each(['08:00', '10:00', '10:30'])('%s: only the safe-ahead jobs move to the night before', (start) => {
    for (const row of moved(start)) expect([row, SAFE_AHEAD.some((s) => row.startsWith(s))]).toEqual([row, true]);
  });
  test('each of them does move', () => {
    const at8 = moved('06:00');
    for (const s of SAFE_AHEAD) expect([s, at8.some((r) => r.startsWith(s))]).toEqual([s, true]);
  });
  test.each(['Thanksgiving Hosting', 'Friendsgiving'])('%s: the turkey keeps a clock', (type) => {
    for (const start of ['08:00', '10:00', '10:30']) {
      const birds = day(type, { startTime: start }).filter((r) => /turkey|bird|casserole/i.test(r.segment));
      expect(birds.length).toBeGreaterThan(0);
      expect([start, birds.filter((r) => !r.time).map((r) => r.segment)]).toEqual([start, []]);
    }
  });
  test('a moved job is reminded the evening before, and every timed job keeps its reminder', () => {
    const e = mk('Game Night', { startTime: '06:00' });
    const rows = pb.effectiveRos(e);
    const said = dayReminders(e);
    for (const r of rows.filter((x) => x.nightBefore)) expect(said.find((x) => x.id === 'ros-' + r.id)).toMatchObject({ date: '2027-06-11', time: '19:00' });
    for (const r of rows.filter((x) => x.time)) expect(said.some((x) => x.id === 'ros-' + r.id)).toBe(true);
  });
});

describe('F10 after midnight is the next day', () => {
  test('the midnight reminder of an 8 PM New Year’s Eve is dated January 1', () => {
    const e = mk("New Year's Eve Party", { date: '2027-12-31', startTime: '20:00' });
    expect(dayReminders(e).find((x) => /^Midnight: the count/.test(x.detail))).toMatchObject({ date: '2028-01-01', time: '00:00' });
    const rows = pb.effectiveRos(e).filter((r) => r.time);
    const key = (r) => `${(r.dayShift || 0) + 1} ${r.time}`;
    expect(rows.map(key)).toEqual(rows.map(key).slice().sort());
  });
});

describe('2.6 pack-up after the program', () => {
  test.each([['Conference', /^Tear down/, /Reception/], ['Board Meeting', /^Collect \+ secure/, /^Adjourn/], ['Client Dinner', /^Write up/, /^Close the evening/], ['Team Retreat', /^Settle the venue/, /^Dinner together/]])('%s', (type, pack, last) => {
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
    const { storedStep } = require('../lib/eventFromSentence');
    const saved = { ...e, timeline: pb.playbookChecklist(e, NOW).map(storedStep) };
    const labels = checklistPhases(saved, saved.timeline.map((t, i) => ({ t, i })), NOW).map((x) => x.label);
    expect(labels).toContain('Too late · do this instead');
  });
});

describe('F8 the proposal is packed down before they leave the spot', () => {
  test('pack down comes right after the ask, before dinner', () => {
    const rows = day('Surprise Proposal');
    expect(at(rows, /^Pack down/)).toBeLessThan(at(rows, /dinner|celebrat|drive|head to/i));
  });
});

describe('F4 and F5 a finished step, or a plan made in time, keeps its words', () => {
  const NEAR = new Date('2027-06-09T12:00:00');
  const planned = () => withSteps(mk('Wedding'));
  const ticked = () => { const e = planned(); return { ...e, timeline: e.timeline.map((t) => ({ ...t, done: true })) }; };
  test('a ticked step is never reworded', () => {
    const e = ticked();
    const fresh = pb.playbookChecklist(e, NEAR);
    expect(fresh.filter((t) => t.provenance.tooLate).map((t) => t.task)).toEqual([]);
    const { reconcileChecklist } = require('../lib/checklistReconcile');
    expect(reconcileChecklist(e.timeline, fresh).rows.map((t) => t.task)).toEqual(e.timeline.map((t) => t.task));
  });
  test('a step reworded and then ticked stays as she ticked it', () => {
    const { reconcileChecklist } = require('../lib/checklistReconcile');
    const open = planned();
    const late = reconcileChecklist(open.timeline, pb.playbookChecklist(open, NEAR)).rows;
    expect(late.some((t) => /no time to mail/.test(t.task))).toBe(true);
    const e = { ...open, timeline: late.map((t) => ({ ...t, done: true })) };
    expect(reconcileChecklist(e.timeline, pb.playbookChecklist(e, NEAR)).rows.map((t) => t.task)).toEqual(late.map((t) => t.task));
  });
  test('done steps are not listed as still possible or too late', () => {
    const e = ticked();
    const labels = checklistPhases(e, e.timeline.map((t, i) => ({ t, i })), NEAR).map((p) => p.label);
    expect(labels.filter((l) => /Still possible|Too late/.test(l))).toEqual([]);
  });
});

describe('F6 and F7 the frozen bird, two days out', () => {
  test.each(['Thanksgiving Hosting', 'Friendsgiving'])('%s says the cited way', (type) => {
    const t = pb.playbookChecklist(mk(type, { date: '2027-01-01' }), NOW).map((r) => r.task).join(' | ');
    expect(t).not.toMatch(/Move the frozen turkey|A frozen bird now/);
    expect(t).toMatch(/30 minutes a pound/);
    expect(t).toMatch(/cook it immediately/);
  });
});

// Self-check 7 (twins): every cold-water thaw the app says carries the cited "cooked immediately".
describe('F7 every cold-water thaw line says to cook at once', () => {
  test.each(['Thanksgiving Hosting', 'Friendsgiving'])('%s', (type) => {
    const p = pb.ALL_PLAYBOOKS.find((x) => x.type === type);
    const said = [];
    const walk = (v) => { if (typeof v === 'string') { if (/cold[- ]water/i.test(v) && /thaw/i.test(v) && v.length < 500) said.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk({ tasks: p.tasks, risks: p.risks, contingencies: p.contingencies, checks: p.dayOfChecklist || p.checklist, all: p });
    expect(said.length).toBeGreaterThan(1);
    expect(said.filter((t) => !/cook it (immediately|as soon as it is thawed)/i.test(t))).toEqual([]);
  });
});

describe('F9 one passed-date rule for every draft that asks someone to come', () => {
  const past = mk('Birthday', { date: '2026-06-12', venue: 'Hall', venueKind: 'venue' });
  const who = { name: 'Sam' };
  const DRAFTS = {
    draftInvite: () => drafts.draftInvite(past, who), draftGuestBrief: () => drafts.draftGuestBrief(past, who), draftRsvpChase: () => drafts.draftRsvpChase(past, who),
    draftDayBeforeDetails: () => drafts.draftDayBeforeDetails(past, who), draftHelperBrief: () => drafts.draftHelperBrief(past, who),
    draftHelperMessage: () => drafts.draftHelperMessage(past, who, { name: 'Rose' }), draftVendorReconfirm: () => drafts.draftVendorReconfirm(past, { name: 'Jo' }, who),
    draftRideLine: () => drafts.draftRideLine(past, { name: 'Jo' }), draftLodgingNote: () => drafts.draftLodgingNote(past, who),
    draftRidesNote: () => drafts.draftRidesNote(past, who), draftGettingHereNote: () => drafts.draftGettingHereNote(past, who), draftTripDetails: () => drafts.draftTripDetails(past, who),
    draftVendorOutreach: () => drafts.draftVendorOutreach(past, { name: 'Jo', category: 'Catering' }, who), draftVenueInquiry: () => drafts.draftVenueInquiry(past, who),
    draftGuestUpdate: () => drafts.draftGuestUpdate(past, { type: 'general' }, who),
    draftVendorBriefAsk: () => drafts.draftVendorBriefAsk(past, { name: 'Jo' }, who), draftDietaryNote: () => drafts.draftDietaryNote(past, who),
    draftParkingInstructions: () => drafts.draftParkingInstructions(past),
  };
  test.each(Object.keys(DRAFTS))('%s', (fn) => {
    const { body } = DRAFTS[fn]();
    expect(body).toMatch(/has passed/);
    expect(body).not.toMatch(/invited|want you there|see you soon|help out|helping out|all set/i);
  });
});

// S5: a row after midnight is the END of the night for every reader that orders the day, not only two of them.
describe('S5 one minute-of-the-day for a schedule row', () => {
  const party = mk("New Year's Eve Party", { date: '2027-12-31', startTime: '20:00' });
  const rows = [
    { id: 'a', time: '20:00', segment: 'Guests arrive', owner: 'Host' },
    { id: 'b', time: '00:00', dayShift: 1, segment: 'Midnight: the count', owner: 'Host' },
  ];
  const late = new Date('2027-12-31T23:50:00');
  beforeAll(() => { jest.setSystemTime(late); });
  afterAll(() => { jest.setSystemTime(NOW); });
  test('the alerts offer the countdown as next at 11:50 PM', () => {
    const next = computeDayAlerts({ ...party, ros: rows }, { now: late }).find((a) => a.id === 'heads-next');
    expect(next && next.headline).toMatch(/Midnight: the count/);
  });
  test('the plan progress offers it as next', () => {
    const p = deriveEventPhaseProgress({ ...party, ros: rows }, late);
    expect(p.nextCue && p.nextCue.label).toMatch(/Midnight: the count/);
  });
  test('the day state offers it as next, and it has not started', () => {
    const d = dayState(party, rows, late);
    expect((d.nextCue || d.nowCue).id).toBe('b');
    expect((d.earlierCues || []).map((r) => r.id)).not.toContain('b');
    expect(dayState(party, rows, new Date('2027-12-31T19:00:00')).started).toBe(false);
  });
  test('a vendor brief lists it last', () => {
    const own = rows.map((r) => ({ ...r, vendorName: 'DJ Ray' }));
    expect(vendorRosSlice([own[1], own[0]], { name: 'DJ Ray' }).map((r) => r.segment)).toEqual(['Guests arrive', 'Midnight: the count']);
  });
});

// S3: every outgoing draft takes the one opening step (past date, then her own party's words), or is excused by name.
describe('S3 one opening step for every message draft', () => {
  const EXCUSED = {
    draftRecap: 'sent after the day: her words only', draftThankYou: 'sent after the day: her words only',
    draftShoppingList: 'her own list, asks nobody to come', draftToast: 'her own words for the day', draftVendorPaymentReminder: 'money is still owed after the day',
  };
  const src = require('fs').readFileSync(require('path').join(__dirname, '../lib/doItForMe.js'), 'utf8');
  const bodies = src.split(/^export function /m).slice(1).filter((b) => b.startsWith('draft'));
  const names = bodies.map((b) => b.slice(0, b.indexOf('(')));
  test('every exported draft is covered or excused', () => {
    expect(names.length).toBeGreaterThan(20);
    const open = bodies.filter((b) => b.split(/^\}/m)[0].includes('opening(given, ')).map((b) => b.slice(0, b.indexOf('(')));
    expect(names.filter((n) => !open.includes(n) && !EXCUSED[n])).toEqual([]);
    expect(Object.keys(EXCUSED).filter((n) => !names.includes(n) || open.includes(n))).toEqual([]);
  });
});

// Round 2 twins: a night-before job has no clock today; the ride check reads the whole night.
describe('R3, R4 the same minute for every reader', () => {
  const rows = [
    { id: 'n', time: null, rel: 'The night before', nightBefore: true, segment: 'Pull the games' },
    { id: 's', time: '08:00', segment: 'Snacks out' },
  ];
  const game = mk('Game Night', { date: '2027-12-31', startTime: '08:00' });
  test('a night-before job has not started the day at 12:30 AM', () => {
    const d = dayState(game, rows, new Date('2027-12-31T00:30:00'));
    expect(d.started).toBe(false);
    expect(d.nowActive).toBe(false);
  });
  test('the ride check waits for a last step after midnight', () => {
    const e = mk("New Year's Eve Party", { date: '2027-12-31', startTime: '20:00' });
    const run = [{ id: 'a', time: '20:00', segment: 'Guests arrive' }, { id: 'b', time: '01:00', dayShift: 1, segment: 'Send-off' }];
    expect(ridesDue(e, run, new Date('2027-12-31T20:30:00'))).toBe(false);
  });
});

// Round 3: only the countdown is pinned to the clock; any other 12:00 AM step moves with the night.
describe('running late at 8:30 PM', () => {
  const late = new Date('2027-12-31T20:30:00');
  beforeAll(() => { jest.setSystemTime(late); });
  afterAll(() => { jest.setSystemTime(NOW); });
  test('a 12:00 AM toast moves; the countdown stays', () => {
    const e = mk("New Year's Eve Party", { date: '2027-12-31', startTime: '20:00', ros: [
      { id: 'c', time: '00:00', dayShift: 1, countdown: true, segment: 'Midnight: the count' }, { id: 'd', time: '00:00', dayShift: 1, segment: 'Dessert' }] });
    const out = runningLate(e, 15, late);
    expect(out.moved.map((r) => r.id)).toEqual(['d']);
  });
  test('the generated countdown, and only it, is marked', () => {
    const rows = day("New Year's Eve Party", { date: '2027-12-31', startTime: '20:00' });
    expect(rows.filter((r) => r.countdown).map((r) => r.segment)).toEqual([expect.stringMatching(/^Midnight: the count/)]);
  });
});
