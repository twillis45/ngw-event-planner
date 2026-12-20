// ─── A CONTACT ADDED AFTER THE INVITE WENT OUT IS LATE (owner report 12/18/2026) ──
// A guest had no email or phone when the invite went out (Share the link, or
// "I sent it myself"). The host added one afterward. The top key "Send your
// invite" did not come back, because after a link share nobody is late (R1,
// aLinkShareHasNoLateGuests). The rule now:
//   - the moment a contact is added to a guest who had none, while the invite is
//     out, the guest is stamped `contactAddedAt` (lib/guestEdits, the one writer);
//   - after a link share or a marked send, a guest is late only with that stamp,
//     no reply and no delivery record. A guest who had a contact all along, or
//     any plan with no stamp, behaves exactly as before.
// Made-up names, @example.com, 555-01XX.
import { guestPath, guestPathState } from '../guestPath';
import { lateInvite } from '../guestRows';
import { guestFieldEdit, guestsFieldEdit, guestContactEdit, addNamesEdit } from '../guestEdits';
import { markInvited } from '../inviteBatch';
import { stampContactAdded } from '../contactAdded';

const now = new Date('2026-12-18T12:00:00');
const SENT = '2026-12-10T11:00:00.000Z';
const base = {
  id: 'c1', type: 'Dinner Party', date: '2099-12-31', guestEstimate: 12, guestMode: 'list',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-30',
};
const withVia = (via, guests) => ({ ...base, invitesSentAt: SENT, invitesSentVia: via, guests });
const path = (ev) => guestPath(guestPathState(ev, { now }), 'Plan for 12');
const apply = (ev, ed) => ({ ...ev, ...ed.patch });
const roster = () => [
  { id: 'g1', name: 'Ada Pine', email: 'ada@example.com' },
  { id: 'g2', name: 'Bo Reed' },
];

for (const via of ['link', 'marked']) {
  test(via + ': a contact added to a guest who had none brings the key back, for that guest only', () => {
    const sent = withVia(via, roster());
    expect(guestPathState(sent, { now }).lateCount).toBe(0);
    const ev = apply(sent, guestContactEdit(sent, 1, 'bo@example.com'));
    expect(ev.guests[1].contactAddedAt).toBeTruthy();
    expect(ev.guests[0].contactAddedAt).toBeUndefined();
    expect(guestPathState(ev, { now }).lateCount).toBe(1);
    const p = path(ev);
    expect(p.current).toBe('invite');
    expect(p.action && p.action.label).toBe('Send your invite');
    expect(lateInvite(ev)).toMatchObject({ count: 1, label: 'Invite 1 new guest' });
  });
}

test('a phone added late counts too', () => {
  const sent = withVia('link', roster());
  const ev = apply(sent, guestFieldEdit(sent, 1, { phone: '555-0101' }, null));
  expect(guestPathState(ev, { now }).lateCount).toBe(1);
});

test('R1 unchanged: a link share with three reachable guests and one Yes has nobody late', () => {
  const ev = withVia('link', [
    { id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
    { id: 'g3', name: 'Cy Lane', phone: '555-0100' },
  ]);
  expect(guestPathState(ev, { now }).lateCount).toBe(0);
  expect(path(ev).current).toBe('replies');
  expect(lateInvite(ev)).toBe(null);
});

test('a guest who had a contact before the invite, with no stamp, is not late', () => {
  const ev = withVia('link', [{ id: 'g1', name: 'Ada Pine', email: 'ada@example.com' }, { id: 'g2', name: 'Bo Reed', phone: '555-0100' }]);
  expect(guestPathState(ev, { now }).lateCount).toBe(0);
});

test('a guest who replied is not late, stamp or not', () => {
  const ev = withVia('link', [{ id: 'g1', name: 'Ada Pine', rsvp: 'Yes', email: 'ada@example.com', contactAddedAt: '2026-12-12T10:00:00.000Z' }]);
  expect(guestPathState(ev, { now }).lateCount).toBe(0);
  expect(lateInvite(ev)).toBe(null);
});

test('once the invite is sent to them, the key clears and the rest of the list is not late', () => {
  const sent = withVia('link', roster());
  const ev = apply(sent, guestContactEdit(sent, 1, 'bo@example.com'));
  const late = lateInvite(ev);
  expect(late.count).toBe(1);
  // What invitesReachedEdit (lib/inviteSend) patches: markInvited on the guests, no first-send fields once invitesSentAt is set.
  const out = { ...ev, guests: markInvited(ev.guests, [{ id: 'g2' }], 'email', '2026-12-18T13:00:00.000Z') };
  expect(out.guests[1].invitedAt).toBeTruthy();
  expect(guestPathState(out, { now }).lateCount).toBe(0);
  expect(lateInvite(out)).toBe(null);
  expect(path(out).action && path(out).action.label).not.toBe('Send your invite');
});

test('with delivery records for the base list, the old rule stands (a new reachable guest is late)', () => {
  const ev = withVia('delivered', [
    { id: 'g1', name: 'Ada Pine', invitedAt: SENT, email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com' },
  ]);
  expect(guestPathState(ev, { now }).lateCount).toBe(1);
});

describe('the stamp writer', () => {
  const at = '2026-12-18T12:00:00.000Z';
  test('stamps once, when a guest with no contact gets one while the invite is out', () => {
    const sent = withVia('link', roster());
    const ed = guestFieldEdit(sent, 1, { email: 'bo@example.com' }, null, { now: at });
    expect(ed.patch.guests[1].contactAddedAt).toBe(at);
    const again = guestFieldEdit({ ...sent, guests: ed.patch.guests }, 1, { phone: '555-0101' }, null, { now: '2026-12-19T00:00:00.000Z' });
    expect(again.patch.guests[1].contactAddedAt).toBe(at);
  });
  test('not when the guest already had a contact', () => {
    const sent = withVia('link', roster());
    const ed = guestFieldEdit(sent, 0, { phone: '555-0101' }, null, { now: at });
    expect(ed.patch.guests[0].contactAddedAt).toBeUndefined();
  });
  test('not when the invite is not out', () => {
    const ev = { ...base, guests: roster() };
    const ed = guestFieldEdit(ev, 1, { email: 'bo@example.com' }, null, { now: at });
    expect(ed.patch.guests[1].contactAddedAt).toBeUndefined();
  });
  test('not for an edit that adds no usable contact (a name, a malformed email)', () => {
    const sent = withVia('link', roster());
    expect(guestFieldEdit(sent, 1, { name: 'Bo R.' }, null, { now: at }).patch.guests[1].contactAddedAt).toBeUndefined();
    expect(guestFieldEdit(sent, 1, { email: 'not-an-email' }, null, { now: at }).patch.guests[1].contactAddedAt).toBeUndefined();
  });
  test('the several-guests writer stamps the same way', () => {
    const sent = withVia('marked', roster());
    const ed = guestsFieldEdit(sent, [0, 1], { phone: '555-0102' }, null, { now: at });
    expect(ed.patch.guests[0].contactAddedAt).toBeUndefined();
    expect(ed.patch.guests[1].contactAddedAt).toBe(at);
  });
  test('stampContactAdded never backfills: a guest with no stamp and a contact stays unstamped', () => {
    const sent = withVia('link', roster());
    expect(stampContactAdded(sent, sent.guests, sent.guests, at)).toEqual(sent.guests);
  });
  test('a brand-new guest added with a name and contact is not stamped (not a contact added to an existing guest)', () => {
    const sent = withVia('link', roster());
    const ed = addNamesEdit(sent, ['Cy Lane cy@example.com']);
    expect(ed.patch.guests[2].contactAddedAt).toBeUndefined();
  });
});

// ─── ONE KEY AT A TIME: INVITE FIRST, THEN NUDGE (owner, 12/18/2026) ─────────
// A late guest has not had the invite, so the nudge does not count them until
// it is sent to them; the shared-link guests stay nudgeable all along.
import { nudgeRecipients, nudgeCount } from '../replyNudge';

describe('the nudge does not count a late guest before the invite reaches them', () => {
  const nowN = new Date('2026-12-18T12:00:00');
  const shared = () => withVia('link', [
    { id: 'g1', name: 'Ada Pine', phone: '555-0100' },
    { id: 'g2', name: 'Bo Reed', phone: '555-0101' },
    { id: 'g3', name: 'Cy Lane', phone: '555-0102', contactAddedAt: '2026-12-12T10:00:00.000Z' },
  ]);
  test('link share: the late guest is out of the nudge, the others stay in', () => {
    const r = nudgeRecipients(shared(), nowN);
    expect(r.text.map((x) => x.id)).toEqual(['g1', 'g2']);
    expect(nudgeCount(r)).toBe(2);
  });
  test('once the invite is sent to the late guest, the shared-link guests are still nudged, and so is she', () => {
    const ev = shared();
    const out = { ...ev, guests: markInvited(ev.guests, [{ id: 'g3' }], 'text', '2026-12-18T13:00:00.000Z') };
    expect(nudgeRecipients(out, nowN).text.map((x) => x.id)).toEqual(['g1', 'g2', 'g3']);
  });
  test('with delivery records, an uninvited late guest is not nudged', () => {
    const ev = withVia('delivered', [
      { id: 'g1', name: 'Ada Pine', email: 'ada@example.com', invitedAt: SENT },
      { id: 'g2', name: 'Bo Reed', email: 'bo@example.com', contactAddedAt: '2026-12-12T10:00:00.000Z' },
    ]);
    expect(nudgeRecipients(ev, nowN).email.map((x) => x.id)).toEqual(['g1']);
  });
});
