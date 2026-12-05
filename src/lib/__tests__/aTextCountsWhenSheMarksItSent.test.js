// ─── A TEXT COUNTS AS SENT WHEN SHE MARKS IT (owner-approved invite renders,
// frames r2-7 and r2-7b; coordinator ruling 12/4/2026) ──────────────────────
// Opening the messages app proves nothing went out (UX_07, UX_08), so a text
// invite is recorded only when she marks it Sent, and "Undo" takes the mark
// back through the same edit: invitesReachedEdit gives the patch and its undo.
const { invitesReachedEdit } = require('../inviteSend');

const AT = '2026-12-04T20:00:00.000Z';
const snap = { subject: 'S', body: 'B', voice: 'as-written', at: AT };
const apply = (ev, patch) => ({ ...ev, ...patch });

describe('Sent, then Undo', () => {
  const EV = {
    id: 'e1',
    guests: [
      { id: 'g1', name: 'Sam Ortiz', phone: '(555) 010-0144' },
      { id: 'g2', name: 'Lee Nunez', phone: '(555) 010-0177', email: 'lee@example.com', invitedAt: '2026-12-01T10:00:00.000Z', invitedVia: 'email' },
    ],
  };

  it('the first text sets the first-send fields, and Undo takes them back', () => {
    const ed = invitesReachedEdit(EV, [EV.guests[0]], 'text', AT, snap);
    const after = apply(EV, ed.patch);
    expect(after.guests[0]).toMatchObject({ invitedAt: AT, invitedVia: 'text' });
    expect(after.invitesSentAt).toBe(AT);
    const back = apply(after, ed.undo(after));
    expect(back.guests).toEqual(EV.guests);
    expect(back.invitesSentAt ?? null).toBeNull();
    expect(back.invitesSentVia ?? null).toBeNull();
    expect(back.invitesSentMessage ?? null).toBeNull();
  });

  it('Undo on a guest already emailed keeps the email: only the text comes off', () => {
    const ev = { ...EV, invitesSentAt: '2026-12-01T10:00:00.000Z', invitesSentVia: 'delivered' };
    const ed = invitesReachedEdit(ev, [ev.guests[1]], 'text', AT, snap);
    const after = apply(ev, ed.patch);
    expect(after.guests[1].invitedVia).toBe('email+text');
    const back = apply(after, ed.undo(after));
    expect(back.guests[1]).toEqual(ev.guests[1]);
    expect(back.invitesSentAt).toBe('2026-12-01T10:00:00.000Z');
  });

  it('Undo leaves alone what changed since: her edit to the guest stays', () => {
    const ed = invitesReachedEdit(EV, [EV.guests[0]], 'text', AT, snap);
    const after = apply(EV, ed.patch);
    const edited = { ...after, guests: after.guests.map((g) => (g.id === 'g1' ? { ...g, name: 'Samuel Ortiz' } : g)) };
    const back = apply(edited, ed.undo(edited));
    expect(back.guests[0]).toEqual({ ...EV.guests[0], name: 'Samuel Ortiz' });
  });
});

// THE NUDGE, BY THE SAME RULE (coordinator ruling, 12/4/2026): a nudge text is
// recorded when she marks it sent, and Undo takes it back through nudgedEdit.
describe('a nudge marked sent, then Undo', () => {
  const { nudgedEdit } = require('../inviteSend');
  const OLD = '2026-11-20T10:00:00.000Z';
  const EV = {
    id: 'e2',
    guests: [
      { id: 'g1', name: 'Sam Ortiz', phone: '(555) 010-0144', invitedAt: OLD, invitedVia: 'text' },
      { id: 'g2', name: 'Lee Nunez', phone: '(555) 010-0177', invitedAt: OLD, invitedVia: 'text', nudgedAt: OLD, nudgedVia: 'email' },
    ],
  };

  it('Undo takes a first nudge back off the guest', () => {
    const ed = nudgedEdit(EV, [EV.guests[0]], 'text', AT);
    const after = apply(EV, ed.patch);
    expect(after.guests[0]).toMatchObject({ nudgedAt: AT, nudgedVia: 'text' });
    expect(apply(after, ed.undo(after)).guests).toEqual(EV.guests);
  });

  it('Undo puts an older nudge back as it was, and keeps other edits', () => {
    const ed = nudgedEdit(EV, [EV.guests[1]], 'text', AT);
    const after = apply(EV, ed.patch);
    const edited = { ...after, guests: after.guests.map((g) => (g.id === 'g1' ? { ...g, name: 'Sam O.' } : g)) };
    const back = apply(edited, ed.undo(edited));
    expect(back.guests[1]).toEqual(EV.guests[1]);
    expect(back.guests[0].name).toBe('Sam O.');
  });
});

// THE ROW SAYS WHAT HAPPENED (coordinator ruling, 12/4/2026): a text is her
// mark, "texted by you", for the invite as for the nudge (lib/inviteBatch
// invitedRowLine, the one source for "Invited …").
describe('how a guest row says the invite went out', () => {
  const { invitedRowLine, TEXTED_BY_YOU } = require('../inviteBatch');
  it('names her mark for a text, and the email by its way', () => {
    expect(TEXTED_BY_YOU).toBe('texted by you');
    expect(invitedRowLine({ invitedVia: 'email' })).toBe('Invited by email');
    expect(invitedRowLine({ invitedVia: 'text' })).toBe('Invited · texted by you');
    expect(invitedRowLine({ invitedVia: 'email+text' })).toBe('Invited by email · texted by you');
    expect(invitedRowLine({})).toBeNull();
    expect(invitedRowLine({ invitedVia: 'text' })).not.toMatch(/sent|opened|phone/i);
  });
});

// UNDO IS COUNTED BACK (coordinator ruling, 12/4/2026): the one undo path
// fires one counter-event with the original's properties (counts and enums,
// never who): invite_sent_undone { via, count }, nudge_text_undone {}.
describe('Undo is counted back, once', () => {
  const load = () => {
    jest.resetModules();
    const calls = [];
    jest.doMock('../analytics', () => {
      const real = jest.requireActual('../analytics');
      return { ...real, track: (event, props) => calls.push({ event, ...props }) };
    });
    const lib = require('../inviteSend');
    return { lib, calls };
  };
  afterEach(() => jest.dontMock('../analytics'));
  const G = { id: 'g1', name: 'Sam Ortiz', phone: '(555) 010-0144' };

  it('an invite text undone fires exactly one invite_sent_undone, with no name or number', () => {
    const { lib, calls } = load();
    const ed = lib.invitesReachedEdit({ guests: [G] }, [G], 'text', AT, snap);
    expect(calls).toEqual([]);                       // building the edit counts nothing
    ed.undo({ guests: [{ ...G, invitedAt: AT, invitedVia: 'text' }], invitesSentAt: AT });
    expect(calls).toEqual([{ event: 'invite_sent_undone', via: 'text', count: 1 }]);
    expect(JSON.stringify(calls)).not.toMatch(/Sam|555|0144/);
  });

  it('a nudge text undone fires exactly one nudge_text_undone', () => {
    const { lib, calls } = load();
    const ed = lib.nudgedEdit({ guests: [G] }, [G], 'text', AT);
    expect(calls).toEqual([]);
    ed.undo({ guests: [{ ...G, nudgedAt: AT, nudgedVia: 'text' }] });
    expect(calls).toEqual([{ event: 'nudge_text_undone' }]);
  });
});
