// L7 (lodging audit 2026-12-14, C3/G7): a plan created 178 days out had its first lodging step dated Dec 12 (before
// the day it was created) and the hero said "The date is close." at 178 days out.
const { eventFromSentence } = require('../eventFromSentence');
const { parseSmartEventText } = require('../smartParseEvent');
const { taskDueInDays } = require('../taskLead');
const { deriveEventCompressionSummary, dateIsClose } = require('../workflowCompression');
const { daysUntil } = require('../dates');

const NOW = new Date('2026-12-14T15:00:00');
const build = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text), said: {}, id: 'cust-l7', rsvpCode: 'R'.repeat(22), now: NOW });

describe('a created plan never has a step dated before today', () => {
  for (const text of ['Anniversary trip to Charleston June 10-14 for 2', 'Girls trip to Nashville March 6-9 for 8']) {
    test(text, () => {
      const ev = build(text);
      const before = ev.timeline.filter((t) => { const d = taskDueInDays(t, ev, NOW); return d != null && d < 0 && !(t.leadDays > 0); });
      expect(before.map((t) => t.task)).toEqual([]);
      expect(ev.timeline.length).toBeGreaterThan(3);
    });
  }
  test('the checklist reconcile cannot restore the early lead (it refreshes from the same generator)', () => {
    const { playbookChecklist } = require('../playbooks');
    const { reconcileChecklist } = require('../checklistReconcile');
    const ev = build('Anniversary trip to Charleston June 10-14 for 2');
    const r = reconcileChecklist(ev.timeline, playbookChecklist(ev, NOW));
    const run = daysUntil(ev.date, NOW);
    expect(r.rows.filter((t) => typeof t.leadDays === 'number' && t.leadDays < -run)).toEqual([]);
  });
  test.each(['Anniversary trip to Charleston June 10-14 for 2', 'Girls trip to Nashville March 6-9 for 8'])('steps that could not fit are spread over the first days, in their authored order: %s', (text) => {
    const ev = build(text);
    const run = daysUntil(ev.date, NOW);
    const rows = ev.timeline.filter((t) => typeof t.leadDays === 'number' && t.leadDays <= 0);
    const earlyDays = [...new Set(rows.filter((t) => -t.leadDays >= run - 14).map((t) => t.leadDays))];
    expect(earlyDays.length).toBeGreaterThan(2);                       // not one pile on the first day
    const onFirstDay = rows.filter((t) => t.leadDays === -run).length;
    expect(onFirstDay).toBeLessThan(rows.filter((t) => -t.leadDays >= run - 14).length);
  });
  test('the spread keeps the authored order of the steps it moved', () => {
    const { playbookChecklist } = require('../playbooks');
    const ev = build('Girls trip to Nashville March 6-9 for 8');
    const clamped = playbookChecklist({ ...ev, createdAt: '2000-01-01T00:00:00.000Z' }, NOW);   // no runway cap: the authored leads
    const now = playbookChecklist(ev, NOW);
    const byId = new Map(now.map((r) => [r.id, r.leadDays]));
    const moved = clamped.filter((r) => typeof r.leadDays === 'number' && byId.get(r.id) !== r.leadDays).sort((a, b) => a.leadDays - b.leadDays || clamped.indexOf(a) - clamped.indexOf(b));
    expect(moved.length).toBeGreaterThan(3);
    for (let i = 1; i < moved.length; i += 1) expect(byId.get(moved[i].id)).toBeGreaterThanOrEqual(byId.get(moved[i - 1].id));
  });
  test('a step that fits stays where it was authored (nothing is pulled earlier than needed)', () => {
    const ev = build('Anniversary trip to Charleston June 10-14 for 2');
    const far = ev.timeline.filter((t) => t.leadDays != null && t.leadDays <= -170);
    expect(far.every((t) => t.leadDays >= -178)).toBe(true);
    expect(ev.timeline.some((t) => t.leadDays === -7 || t.leadDays === -14)).toBe(true);
  });
});

describe('"the date is close" has a definition: under 60% of the event type\'s usual lead time (compressed or rush)', () => {
  const at = (days, type = 'Couples Trip') => deriveEventCompressionSummary({ type, date: new Date(NOW.getTime() + days * 86400000).toISOString().slice(0, 10), timeline: [
    { id: 'a', task: 'Book the place to stay', leadDays: -210 }, { id: 'b', task: 'x', leadDays: -30 }] }, (d) => daysUntil(d, NOW));
  test('178 days out is not close (the old test, any headline, would have said so)', () => { expect(at(178) && at(178).headline).toBeTruthy(); expect(dateIsClose(at(178))).toBe(false); });
  test('a week out is close', () => { expect(dateIsClose(at(7))).toBe(true); });
});

// L7b: the host-typed stay dates are on the Calendar
const { calendarItems } = require('../planCalendar');
describe('the money-safe dates the host typed are on the Calendar', () => {
  const EV = (o = {}) => ({ id: 'g', name: 'Girls Trip', type: 'Group Trip', isDestination: true, date: '2027-03-06', endDate: '2027-03-09', guestCount: 8, timeline: [],
    lodging: { hotelName: 'Lakeside House', from: 'typed off the confirmation', code: 'C1', deadline: '2027-01-20' },
    moneyDates: { refundDeadline: '2027-02-01', installmentDue: '2027-01-15', headcountDue: '2027-02-10' }, ...o });
  const money = (e) => calendarItems(e, NOW).items.filter((i) => i.kind === 'money');
  test('refund, payment, headcount and rate-deadline dates all appear, on their days', () => {
    const m = money(EV());
    expect(m.map((i) => i.date).sort()).toEqual(['2027-01-15', '2027-01-20', '2027-02-01', '2027-02-10']);
    expect(m.find((i) => i.date === '2027-02-01').label).toMatch(/Refund window closes/);
    expect(m.find((i) => i.date === '2027-01-20').label).toMatch(/rate ends/i);
  });
  test('red-proof twin: remove the typed dates and the Calendar has none', () => {
    expect(money(EV({ moneyDates: undefined, lodging: { hotelName: 'X', from: 'typed off the confirmation' } }))).toEqual([]);
  });
  test('a plan for two has no headcount date', () => {
    expect(money(EV({ type: 'Couples Trip', guestCount: 2 })).map((i) => i.date)).not.toContain('2027-02-10');
  });
});
