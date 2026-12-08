// EVERY SECTION KEEPS A STRONG HERO HEADLINE (owner, 11/29/2026; UX_12 §4).
// Venue, Guests and Calendar opened with their title alone. Their headline is
// one fact, read from what the section already shows. Made-up plans, local dates.
import { SECTION_LABELS } from '../sectionDirectory';
import { venueHeadline, calendarHeadline, guestsHeadline } from '../sectionHeadlines';

const NOW = new Date(2026, 10, 29, 12);   // Sunday, November 29

describe('Venue', () => {
  test('the place’s name, with its town under it', () => {
    const h = venueHeadline({ venue: 'The Ironwood Room', venueCity: 'Annapolis', venueState: 'MD' });
    expect(h.figure).toBe('The Ironwood Room');
    expect(h.sub).toBe('Annapolis, MD');
    expect(h.label).toBe(SECTION_LABELS.venue);
  });
  test('no place yet: the question', () => {
    expect(venueHeadline({}).figure).toBe('Where is it?');
    expect(venueHeadline({}).sub).toBe('');
  });
});

describe('Calendar', () => {
  const EV = {
    id: 'cal-h', date: '2026-12-17', startTime: '15:00', startTimeSource: 'host',
    timeline: [
      { id: 't0', task: 'Decide: cooking or potluck', leadDays: -21 },   // Nov 26: late
      { id: 't1', task: 'Order the turkey', leadDays: -18 },            // Nov 29: today
      { id: 't2', task: 'Plan the oven schedule', leadDays: -16 },      // Dec 1: this week
    ],
  };
  test('late first, with the days to go under it', () => {
    const h = calendarHeadline(EV, NOW);
    expect(h.figure).toBe('1 late');
    expect(h.sub).toBe('18 days to go.');
  });
  test('nothing late: due today, then this week', () => {
    const done0 = { ...EV, timeline: EV.timeline.map((t) => (t.id === 't0' ? { ...t, done: true } : t)) };
    expect(calendarHeadline(done0, NOW).figure).toMatch(/^\d+ due today$/);
    const onlyWeek = { ...EV, timeline: [EV.timeline[2]] };
    expect(calendarHeadline(onlyWeek, NOW).figure).toMatch(/^\d+ this week$/);
  });
  test('the day before and the day', () => {
    expect(calendarHeadline({ date: '2026-11-30' }, NOW).sub).toBe('Tomorrow is the day.');
    expect(calendarHeadline({ date: '2026-11-29' }, NOW).sub).toBe('Today is the day.');
    expect(calendarHeadline({}, NOW).sub).toBe('');
  });
});

describe('Guests', () => {
  const names = ['Rosa Lane', 'Theo Park', 'Ida Moss', 'Ben Ruiz', 'Ana Cole', 'Lee Fox', 'Max Hart', 'Eve Dunn'];
  const EV = {
    id: 'g-h', date: '2026-12-21', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
    plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-10', invitesSentAt: '2026-11-20T15:00:00.000Z',
    guests: names.map((n, i) => ({ id: 'g' + i, name: n, rsvp: i < 5 ? 'Yes' : i === 5 ? 'No' : '' })),
  };
  test('replies by name: who is coming of the plan, and who hasn’t replied by when', () => {
    const h = guestsHeadline(EV, { now: NOW });
    expect(h.figure).toBe('5 of 8 coming');
    expect(h.sub).toBe('2 haven’t replied · replies by Dec 10.');
    expect(h.label).toBe('Who’s coming');
  });
  test('everyone answered', () => {
    const all = { ...EV, guests: EV.guests.map((g) => ({ ...g, rsvp: g.rsvp || 'No' })) };
    expect(guestsHeadline(all, { now: NOW }).sub).toBe('Everyone has replied.');
  });
  test('a question still open: no figure, the question leads', () => {
    expect(guestsHeadline({ id: 'new', guests: [] }, { now: NOW })).toBeNull();
  });
});
// That the three sections render it, at the display size, is the e2e's job:
// hostv2/e2e/everySectionHasADisplayHeadline.spec.mjs (red on main at all four sizes).
