// THE INVITE SAYS HOW IT WENT OUT (owner, 12/1/2026, iPad: "Your invite · Sent"
// with 0 named and Replies 0 of 0). UX_07/UX_08: never imply a delivery that
// did not happen. Each writer records its channel in one field, invitesSentVia
// ('delivered' | 'link' | 'marked'), with the first send; one reader,
// lib/guestPath inviteSentLabel, says it:
//   guests with a delivery record   -> "Sent to N"
//   a shared link (or no channel)   -> "Link shared"
//   the host's own mark             -> "You marked it sent"
const { invitesReachedEdit, inviteSentFields, linkSharedFields, markedSentFields } = require('../inviteSend');
const { inviteSentLabel, guestPath, guestPathState } = require('../guestPath');

const AT = '2026-12-01T10:00:00.000Z';
const EV = { id: 'ev', guestCount: 12, guestMode: 'list', plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-26', guests: [] };
const G = [{ id: 'g1', name: 'Rosa Lane', email: 'rosa@example.com' }, { id: 'g2', name: 'Sam Ortiz', phone: '555-010-2211' }];

describe('each writer records how the invite went out', () => {
  test('an email or text that reached guests: delivered', () => {
    const ed = invitesReachedEdit({ ...EV, guests: G }, [G[0]], 'email', AT, { at: AT });
    expect(ed.patch.invitesSentAt).toBe(AT);
    expect(ed.patch.invitesSentVia).toBe('delivered');
  });
  test('Share, Text, WhatsApp and a post: the link went out', () => {
    for (const ch of ['share', 'sms', 'whatsapp', 'invite']) expect(inviteSentFields(EV, ch, { at: AT }, AT)).toMatchObject({ invitesSentAt: AT, invitesSentVia: 'link' });
  });
  test('another way: the host marked it sent', () => {
    expect(inviteSentFields(EV, 'other', { at: AT }, AT)).toMatchObject({ invitesSentAt: AT, invitesSentVia: 'marked' });
  });
  test('copying is not a send', () => {
    expect(inviteSentFields(EV, 'copy', { at: AT }, AT)).toEqual({});
  });
  test('a completed share of the reply link: the link went out', () => {
    expect(linkSharedFields(EV, AT)).toEqual({ invitesSentAt: AT, invitesSentVia: 'link' });
  });
  test('"I sent it" / "Mark it sent": marked', () => {
    expect(markedSentFields(EV, AT)).toEqual({ invitesSentAt: AT, invitesSentVia: 'marked' });
  });
  test('the first send stays the first: a later one writes nothing', () => {
    const out = { ...EV, invitesSentAt: AT, invitesSentVia: 'marked' };
    expect(linkSharedFields(out, '2026-12-02T10:00:00.000Z')).toEqual({});
    expect(markedSentFields(out, '2026-12-02T10:00:00.000Z')).toEqual({});
  });
});

describe('one reader says it', () => {
  test('not out yet: nothing to say', () => {
    expect(inviteSentLabel(EV)).toBe(null);
  });
  test('guests with a delivery record: Sent to N', () => {
    const guests = [{ ...G[0], invitedAt: AT, invitedVia: 'email' }, { ...G[1], invitedAt: AT, invitedVia: 'text' }];
    expect(inviteSentLabel({ ...EV, guests, invitesSentAt: AT, invitesSentVia: 'delivered' })).toBe('Sent to 2');
  });
  test('the link, with no one recorded: Link shared', () => {
    expect(inviteSentLabel({ ...EV, invitesSentAt: AT, invitesSentVia: 'link' })).toBe('Link shared');
  });
  test('the host marked it: You marked it sent', () => {
    expect(inviteSentLabel({ ...EV, guests: G, invitesSentAt: AT, invitesSentVia: 'marked' })).toBe('You marked it sent');
  });
  test('an old plan with only invitesSentAt and no one recorded: Link shared', () => {
    expect(inviteSentLabel({ ...EV, invitesSentAt: AT })).toBe('Link shared');
  });
  test('the Guests path says it on Your invite, never a bare "Sent"', () => {
    const ev = { ...EV, invitesSentAt: AT };
    const p = guestPath(guestPathState(ev, { now: new Date('2026-12-01T12:00:00') }));
    const step = p.steps.find((s) => s.k === 'invite');
    expect(step.val).toBe('Link shared');
  });
});

// ONE SOURCE FOR THE CLAIM EVERYWHERE (coordinator relay, 12/1/2026): the
// invite row's line and the calendar's entry say what Your invite says, each
// keeping its own date. The same three plans as the e2e.
describe('every surface says it the same way', () => {
  const { draftStatus } = require('../inviteMessageDraft');
  const { calendarItems } = require('../planCalendar');
  const msg = { at: AT, subject: 'You’re invited', body: 'Come celebrate Dana.', voice: 'as-written' };
  const PLANS = [
    ['old plan, no one named', { ...EV, date: '2026-12-26', invitesSentAt: AT, invitesSentMessage: msg }, 'Link shared'],
    ['marked by the host', { ...EV, date: '2026-12-26', invitesSentAt: AT, invitesSentVia: 'marked', invitesSentMessage: msg }, 'You marked it sent'],
    ['two named guests got it', { ...EV, date: '2026-12-26', invitesSentAt: AT, invitesSentVia: 'delivered', invitesSentMessage: msg,
      guests: [{ ...G[0], invitedAt: AT, invitedVia: 'email' }, { ...G[1], invitedAt: AT, invitedVia: 'text' }, { id: 'g3', name: 'Ann Cho' }] }, 'Sent to 2'],
  ];
  test('in UTC the fixture is Dec 1 (the day the rows above expect there)', () => {
    expect(new Date(AT).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })).toBe('Dec 1');
  });
  for (const [what, ev, says] of PLANS) {
    test(`${what}: the invite row's line`, () => {
      const s = draftStatus(ev);
      expect(s.kind).toBe('sent');
      // The host's own calendar day for the stored instant (the line shows it in
      // her zone). No one instant is Dec 1 from UTC−11 to UTC+14 (Dec 1 in
      // Midway needs ≥ 11:00 UTC, in Kiritimati < 10:00 UTC), so the expected
      // day is read in the run's zone, the way the product formats it.
      const day = new Date(AT).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      expect(s.line).toBe(says + ' on ' + day + ' · see what went out');
    });
    test(`${what}: the calendar's entry`, () => {
      const item = calendarItems(ev, new Date('2026-12-02T12:00:00')).items.find((x) => x.id === 'sent-invite');
      expect(item && item.label).toBe('Invite · ' + says);
    });
  }
});

// THE WALK, 12/29/2026: a reply the host recorded herself made the invite "out", and the row then said "Link shared". Nothing was shared.
describe('out only because a guest answered', () => {
  test('no send is claimed: the row names no way it went', () => {
    const ev = { ...EV, guests: [{ id: 'g1', name: 'Sam Lee', rsvp: 'Yes' }] };
    const p = guestPathState(ev);
    expect(p.sent).toBe(true);
    const step = guestPath(p).steps.find((x) => x.k === 'invite');
    expect(step.val).toBe('Not marked sent');   // approved words, 12/29/2026
  });
});
