// A REPLY THROUGH HER OWN INVITE STAYS ON HER ROW (owner bug report 12/4/2026:
// "Host sent invite by email and guest put different name and contact
// information. App picked it up as new guest.").
//
// The class: a reply matched to a guest by what she TYPED instead of the
// invite's guest identity. One function now decides (guestMerge
// replyGuestMatch): her link's row id first, then the shared link's name
// rules, then one row with her exact email or phone, and only then a new
// guest. What she typed that differs from the host's row is kept on the row
// (`repliedAs`) and shown to the host; the host's own name, email and phone
// change only when the host says so.
//
// The sweep below fails on any file that attaches a reply, or emails a guest,
// without the guest's identity. Made-up names, @example.com, 555-01XX.
import fs from 'fs';
import path from 'path';
import {
  mergeGuestReplies, replyGuestMatch, replyFromServerRow, repliedAsLine, acceptRepliedAs, keepHostsDetails,
} from '../guestMerge';

const LIST = () => [
  { id: 'g-mag', name: 'Margaret Allen', email: 'margaret.allen@example.com', phone: '(555) 010-0101', rsvp: '', invitedAt: '2026-12-01T12:00:00Z' },
  { id: 'g-bo', name: 'Bo Reed', email: 'bo@example.com', rsvp: '' },
  { id: 'g-cy', name: 'Cy Park', rsvp: '' },
];

describe('the matcher: her link decides first', () => {
  test('her link + a different name → her row, no new guest', () => {
    const sub = { name: 'Maggie A.', rsvp: 'Yes', guestId: 'g-mag' };
    expect(replyGuestMatch(LIST(), sub)).toEqual({ ix: 0, by: 'link' });
    const { guests, added } = mergeGuestReplies(LIST(), [sub]);
    expect(added).toBe(0);
    expect(guests).toHaveLength(3);
    expect(guests[0]).toMatchObject({ id: 'g-mag', name: 'Margaret Allen', rsvp: 'Yes' });
  });

  test('her link + a different email and phone → her row; the host’s email and phone stay', () => {
    const sub = { name: 'Margaret Allen', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@work.example.com', phone: '(555) 010-0199' };
    const { guests, added } = mergeGuestReplies(LIST(), [sub]);
    expect(added).toBe(0);
    expect(guests[0]).toMatchObject({ email: 'margaret.allen@example.com', phone: '(555) 010-0101' });
    expect(guests[0].repliedAs).toEqual({ email: 'maggie@work.example.com', phone: '(555) 010-0199' });
  });

  test('no link + her exact email → the guest already on the list', () => {
    const sub = { name: 'Maggie A.', rsvp: 'No', email: 'Margaret.Allen@example.com ' };
    expect(replyGuestMatch(LIST(), sub)).toEqual({ ix: 0, by: 'contact' });
    const { guests, added } = mergeGuestReplies(LIST(), [sub]);
    expect(added).toBe(0);
    expect(guests[0]).toMatchObject({ id: 'g-mag', rsvp: 'No', name: 'Margaret Allen' });
    expect(guests[0].repliedAs).toEqual({ name: 'Maggie A.' });
  });

  test('no link + her exact phone → the guest already on the list', () => {
    expect(replyGuestMatch(LIST(), { name: 'M', phone: '+1 555-010-0101' })).toEqual({ ix: 0, by: 'contact' });
  });

  test('an email two rows share (a household) decides nothing', () => {
    const list = [...LIST(), { id: 'g-al', name: 'Al Allen', email: 'margaret.allen@example.com' }];
    expect(replyGuestMatch(list, { name: 'Maggie A.', email: 'margaret.allen@example.com' }).ix).toBe(-1);
  });

  test('no link + no match → a new guest (the shared link’s only way onto the list)', () => {
    const sub = { name: 'Dee Stone', rsvp: 'Yes', email: 'dee@example.com', idempotencyKey: 'k-dee' };
    expect(replyGuestMatch(LIST(), sub)).toEqual({ ix: -1, by: null });
    const { guests, added } = mergeGuestReplies(LIST(), [sub]);
    expect(added).toBe(1);
    expect(guests[3]).toMatchObject({ id: 'g-rsvp-k-dee', name: 'Dee Stone' });
  });

  test('a link for another event’s guest claims nobody here', () => {
    // The server resolves a token only within its own event (backend
    // guest_links.guest_for_token); an id this list doesn't have is no claim.
    const sub = { name: 'Dee Stone', rsvp: 'Yes', guestId: 'g-other-event', idempotencyKey: 'k-x' };
    expect(replyGuestMatch(LIST(), sub)).toEqual({ ix: -1, by: null });
    const { guests } = mergeGuestReplies(LIST(), [sub]);
    expect(guests.filter((g) => g.rsvp === 'Yes').map((g) => g.name)).toEqual(['Dee Stone']);
  });

  test('her link wins over another guest’s name and email typed on it', () => {
    const sub = { name: 'Bo Reed', email: 'bo@example.com', rsvp: 'No', guestId: 'g-mag' };
    expect(replyGuestMatch(LIST(), sub)).toEqual({ ix: 0, by: 'link' });
  });
});

describe('what she typed is shown, never written over the host’s row', () => {
  test('the line the host reads', () => {
    expect(repliedAsLine({ name: 'Maggie A.', email: 'maggie@example.com' })).toBe('Replied as “Maggie A.” · maggie@example.com');
    expect(repliedAsLine({ phone: '(555) 010-0199' })).toBe('Replied with (555) 010-0199');
    expect(repliedAsLine(null)).toBe('');
  });

  test('a blank email is filled from her reply, and her deleted reply takes it off again', () => {
    const first = mergeGuestReplies(LIST(), [{ name: 'Cy P.', rsvp: 'Yes', guestId: 'g-cy', email: 'cy@example.com', idempotencyKey: 'k-cy' }]);
    expect(first.guests[2]).toMatchObject({ email: 'cy@example.com', repliedAs: { name: 'Cy P.' } });
    const gone = mergeGuestReplies(first.guests, [{ name: 'Cy P.', guestId: 'g-cy', withdrawn: true, idempotencyKey: 'k-cy' }]);
    expect(gone.guests[2]).toMatchObject({ id: 'g-cy', name: 'Cy Park', email: '', rsvp: '' });
    expect(gone.guests[2].repliedAs).toBeUndefined();
  });

  test('her deleted reply never takes the host’s own email off her row', () => {
    const first = mergeGuestReplies(LIST(), [{ name: 'Maggie A.', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@example.com' }]);
    const gone = mergeGuestReplies(first.guests, [{ name: 'Maggie A.', guestId: 'g-mag', withdrawn: true }]);
    expect(gone.guests[0]).toMatchObject({ email: 'margaret.allen@example.com', phone: '(555) 010-0101', rsvp: '' });
  });

  test('re-arriving on every visit, the same reply is not news', () => {
    const sub = { name: 'Maggie A.', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@example.com', at: '2026-12-04T15:00:00Z' };
    const first = mergeGuestReplies(LIST(), [sub]);
    const again = mergeGuestReplies(first.guests, [sub]);
    expect(again.merged + again.added).toBe(0);
    expect(again.guests).toEqual(first.guests);
  });

  test('"Use these details": her row takes them, the old name kept as an alias', () => {
    const { guests } = mergeGuestReplies(LIST(), [{ name: 'Maggie Allen', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@example.com' }]);
    const used = acceptRepliedAs(guests, 'g-mag');
    expect(used[0]).toMatchObject({ name: 'Maggie Allen', email: 'maggie@example.com', aka: ['margaret allen'] });
    expect(used[0].repliedAs).toBeUndefined();
    // Her reply re-arriving asks nothing more.
    const again = mergeGuestReplies(used, [{ name: 'Maggie Allen', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@example.com' }]);
    expect(again.guests[0].repliedAs).toBeUndefined();
  });

  test('"Keep yours": the host’s row stays, and the same details don’t ask again', () => {
    const sub = { name: 'Maggie A.', rsvp: 'Yes', guestId: 'g-mag', email: 'maggie@example.com' };
    const { guests } = mergeGuestReplies(LIST(), [sub]);
    const kept = keepHostsDetails(guests, 'g-mag');
    expect(kept[0]).toMatchObject({ name: 'Margaret Allen', email: 'margaret.allen@example.com' });
    expect(kept[0].repliedAs).toBeUndefined();
    expect(mergeGuestReplies(kept, [sub]).guests[0].repliedAs).toBeUndefined();
    // New details are a new question.
    const changed = mergeGuestReplies(kept, [{ ...sub, email: 'maggie@home.example.com' }]);
    expect(changed.guests[0].repliedAs).toEqual({ name: 'Maggie A.', email: 'maggie@home.example.com' });
  });

  test('a server row keeps her link’s id through the one mapping', () => {
    const r = replyFromServerRow({ guest_name: 'Maggie A.', rsvp: 'Yes', guest_id: 'g-mag', email: 'maggie@example.com', idempotency_key: 'k1', submitted_at: '2026-12-04T15:00:00Z' });
    expect(r).toMatchObject({ name: 'Maggie A.', guestId: 'g-mag', email: 'maggie@example.com', idempotencyKey: 'k1', at: '2026-12-04T15:00:00Z' });
  });
});

// ── THE SWEEP: every place a reply meets a guest, and every email to a guest ──
const ROOT = path.resolve(__dirname, '../../..');
// The shared code jest can read. hostv2's reply read-back
// is proved in the browser (e2e aReplyKeepsTheInvitedGuest: one row, her
// details shown, the host's kept), not by reading its source.
const DIRS = ['src'];
const files = () => {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!/__tests__|node_modules/.test(e.name)) walk(p); }
      else if (/\.(js|jsx|mjs)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(p);
    }
  };
  for (const d of DIRS) if (fs.existsSync(path.join(ROOT, d))) walk(path.join(ROOT, d));
  return out;
};
const rel = (p) => path.relative(ROOT, p);

test('sweep: a server reply row becomes a reply only through replyFromServerRow', () => {
  // A hand-made mapping is where the old app dropped her link's guest_id.
  const offenders = files().filter((f) => !/lib\/guestMerge\.js$/.test(f)
    && /name:\s*\w+\.guest_name\b/.test(fs.readFileSync(f, 'utf8')));
  expect(offenders.map(rel)).toEqual([]);
});

test('sweep: nothing attaches a reply by name on its own', () => {
  // matchGuestIndexByName is one step of the matcher. Its other callers
  // resolve a helper's typed name (helperResponsibility, and the playbook's
  // helper count that mirrors it), which is not a reply.
  const allowed = /lib\/(guestMerge|helperResponsibility|playbooks\/index)\.js$/;
  const offenders = files().filter((f) => !allowed.test(f) && /matchGuestIndexByName\s*\(/.test(fs.readFileSync(f, 'utf8')));
  expect(offenders.map(rel)).toEqual([]);
});

test('sweep: every email to a guest names her row, so it carries her own reply link', () => {
  // A createMessage whose recipient is a guest (g.email / guest.email) must
  // carry guest_id: without it the server sends the shared link, and her reply
  // is matched by whatever she types.
  const offenders = [];
  for (const f of files()) {
    const src = fs.readFileSync(f, 'utf8');
    const re = /createMessage\(/g; let m;
    while ((m = re.exec(src))) {
      const call = src.slice(m.index, m.index + 1600);
      const end = call.indexOf('});');
      const body = end > 0 ? call.slice(0, end) : call;
      if (/recipient_email:\s*(g|guest)\.email\b/.test(body) && !/guest_id/.test(body)) {
        offenders.push(rel(f) + ':' + src.slice(0, m.index).split('\n').length);
      }
    }
  }
  expect(offenders).toEqual([]);
});

// The invite page sending her link's token with every reply (it was sent only
// when the host's row had a name) is a BEHAVIOR claim: it is proved in the
// browser, e2e/aReplyKeepsTheInvitedGuest.spec.mjs.

// Her link now fills her form with the contact the host has (owner, 12/25/2026), so most replies send it straight back.
describe('her own details sent back unchanged', () => {
  const unchanged = (phone) => ({ name: 'Margaret Allen', rsvp: 'Yes', guestId: 'g-mag', idempotencyKey: 'k1',
    email: 'margaret.allen@example.com', phone });

  test.each(['(555) 010-0101', '5550100101', ''])('no second row, nothing wiped, nothing to ask (phone sent as %j)', (phone) => {
    const { guests, added } = mergeGuestReplies(LIST(), [unchanged(phone)]);
    expect(added).toBe(0);
    expect(guests).toHaveLength(3);
    expect(guests[0]).toMatchObject({ email: 'margaret.allen@example.com', phone: '(555) 010-0101' });
    expect(guests[0].repliedAs).toBeUndefined();
    expect(guests[0].contactFromReply).toBeUndefined();
  });

  test('deleting that reply leaves the host’s own email and phone on the list', () => {
    const sent = mergeGuestReplies(LIST(), [unchanged('(555) 010-0101')]).guests;
    const { guests } = mergeGuestReplies(sent, [{ name: 'Margaret Allen', guestId: 'g-mag', idempotencyKey: 'k1', withdrawn: true }]);
    expect(guests[0]).toMatchObject({ email: 'margaret.allen@example.com', phone: '(555) 010-0101' });
  });
});
