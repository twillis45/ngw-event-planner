// Simulator walk, batch 2 (12/29/2026): invites "out" only by hand records ("I told Sam myself", a reply) and a date
// change said nothing, because lateChange asked for invitesSentAt. Every record invitesOut counts must count here.
import { withToldFacts, lateChange, lateChangeToast, lateChangeRecipients } from '../lateChange';

const base = (over) => ({ id: 'e1', name: 'Ana’s 40th', type: 'Birthday', date: '2027-01-02', guests: [{ id: 'g1', name: 'Sam', phone: '301-555-0101' }, { id: 'g2', name: 'Bo', phone: '301-555-0102' }], ...over });
const move = (ev) => ({ ...ev, ...withToldFacts(ev, { date: '2027-01-09' }) });

test.each([
  ['she told a guest herself', { guestTold: { g1: { at: '2026-12-20T10:00:00Z', channel: 'text', attested: true } } }],
  ['a per-guest send stamp', { guests: [{ id: 'g1', name: 'Sam', phone: '301-555-0101', invitedAt: '2026-12-20T10:00:00Z' }] }],
  ['a reply', { guests: [{ id: 'g1', name: 'Sam', rsvp: 'Yes', phone: '301-555-0101' }] }],
  ['the app’s own send', { invitesSentAt: '2026-12-20T10:00:00Z' }],
])('%s: the date change is flagged and the guest is listed to tell', (_name, over) => {
  const ev = base(over);
  const next = move(ev);
  expect(lateChange(next)).toMatchObject({ words: ['day'] });
  expect(lateChangeToast(ev, withToldFacts(ev, { date: '2027-01-09' }))).toContain('haven’t been told');
  expect(lateChangeRecipients(next).text.map((g) => g.id)).toContain('g1');
});

test('nobody invited yet: nothing is kept or flagged', () => {
  const next = move(base());
  expect(next.guestsToldFacts).toBeUndefined();
  expect(lateChange(next)).toBeNull();
});

test('the first record of an invite starts from what the plan says then', () => {
  const stale = base({ guestsToldFacts: { date: '2026-12-31', endDate: '', time: '', place: '' } });
  const patch = withToldFacts(stale, { guestTold: { g1: { at: '2026-12-20T10:00:00Z', attested: true } } });
  expect(lateChange({ ...stale, ...patch })).toBeNull();
});
