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
