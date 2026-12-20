// ─── WHO THE INVITE GOES TO IS ONE LIST (12/18/2026) ──────────────────────────
// The guests kit's send sheet and the old invite sheet (?guests=old, ?parts=old)
// both ask lib/invitesOut sendRecipients. When the page says "Invite N new
// guests" it is those guests only; otherwise it is the whole list, as before.
// Made-up names, @example.com, 555-01XX.
import { sendRecipients } from '../invitesOut';
import { lateInvite } from '../guestRows';
import { inviteRecipients } from '../inviteBatch';
import { guestToldMap } from '../guestTold';

const SENT = '2026-12-10T11:00:00.000Z';
const base = { id: 's1', type: 'Dinner Party', date: '2099-12-31', guestMode: 'list' };
const names = (r) => [...r.email, ...r.text].map((x) => x.name).sort();

test('shared by link, one contact added after: the send goes to that guest only', () => {
  const ev = { ...base, invitesSentAt: SENT, invitesSentVia: 'link', guests: [
    { id: 'g1', name: 'Ada Pine', email: 'ada@example.com' },
    { id: 'g2', name: 'Bo Reed', email: 'bo@example.com', contactAddedAt: '2026-12-15T10:00:00.000Z' },
    { id: 'g3', name: 'Cy Lane', phone: '555-0100' },
  ] };
  expect(lateInvite(ev)).toMatchObject({ count: 1 });
  expect(names(sendRecipients(ev))).toEqual(['Bo Reed']);
});

test('the first send keeps the whole list', () => {
  const ev = { ...base, guests: [
    { id: 'g1', name: 'Ada Pine', email: 'ada@example.com' },
    { id: 'g2', name: 'Cy Lane', phone: '555-0100' },
  ] };
  expect(lateInvite(ev)).toBe(null);
  expect(sendRecipients(ev)).toEqual(inviteRecipients(ev.guests, guestToldMap(ev)));
  expect(names(sendRecipients(ev))).toEqual(['Ada Pine', 'Cy Lane']);
});

test('shared by link with nobody late: unchanged, the whole list', () => {
  const ev = { ...base, invitesSentAt: SENT, invitesSentVia: 'link', guests: [
    { id: 'g1', name: 'Ada Pine', email: 'ada@example.com' },
    { id: 'g2', name: 'Cy Lane', phone: '555-0100' },
  ] };
  expect(names(sendRecipients(ev))).toEqual(['Ada Pine', 'Cy Lane']);
});

test('no plan, no list: empty, not a throw', () => {
  expect(sendRecipients(null).email).toEqual([]);
  expect(sendRecipients({}).text).toEqual([]);
});
