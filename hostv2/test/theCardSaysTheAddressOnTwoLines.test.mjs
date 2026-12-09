// ─── THE INVITE PICTURE SAYS THE ADDRESS ON TWO LINES (owner, 12/8/2026) ────
// The guest's page prints the street line, then "City, ST ZIP" (venueLineParts).
// The picture the host's browser draws for the email says it the same way: the
// street line, then the town line (quieter), each wrapped inside the card on its
// own, never one run. A venue with no town stays one line. The picture's width
// does not change; only its height follows the text.
import { describe, it, expect } from 'vitest';
import { planInviteCard } from '../src/inviteCardImage.js';
import { inviteCardModel } from '../../src/lib/inviteCard.js';

const CHAR = 7;                                   // a stand-in font: 7 px a character
const ctx = () => ({ font: '', measureText: (t) => ({ width: String(t).length * CHAR }) });
const INNER = 380 - 2 * 26;                       // W - PAD * 2 (inviteCardImage.js)
const base = (ev) => inviteCardModel({ name: 'Reed Reunion', date: '2027-12-04', startTime: '18:00', startTimeSource: 'host', ...ev });
const whereOps = (ops) => ops.filter((o) => o.k === 'val' && !/December|PM|Reed/.test(o.text));

const FULL = { venue: 'The Boathouse', venueKind: 'venue', venueAddress: '9 Dock Rd', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' };

describe('the picture says the address on two lines', () => {
  it('the model carries the street line and the town line', () => {
    const w = base(FULL).facts.find((f) => f.label === 'Where');
    expect(w).toEqual({ label: 'Where', value: 'The Boathouse · 9 Dock Rd', tail: 'Annapolis, MD 21401' });
  });

  it('draws the street line, then the town line in the quiet ink, with the ZIP', () => {
    const { ops } = planInviteCard(ctx(), base(FULL), null, null);
    const w = whereOps(ops);
    expect(w.map((o) => o.text)).toEqual(['The Boathouse · 9 Dock Rd', 'Annapolis, MD 21401']);
    expect(w.map((o) => !!o.quiet)).toEqual([false, true]);
    expect(w[1].y).toBeGreaterThan(w[0].y);
  });

  it('a street with no town is one line; a name with no street keeps its town below it', () => {
    const street = whereOps(planInviteCard(ctx(), base({ venue: '271 Whitaker Rd', venueKind: 'venue' }), null, null).ops);
    expect(street.map((o) => o.text)).toEqual(['271 Whitaker Rd']);
    expect(street[0].quiet).toBeUndefined();
    const name = whereOps(planInviteCard(ctx(), base({ venue: 'The Loft', venueKind: 'venue', venueCity: 'Bowie', venueState: 'MD' }), null, null).ops);
    expect(name.map((o) => o.text)).toEqual(['The Loft', 'Bowie, MD']);
  });

  it('no ZIP: the town line ends at the state, with no stray comma', () => {
    const w = whereOps(planInviteCard(ctx(), base({ ...FULL, venueZip: '' }), null, null).ops);
    expect(w.map((o) => o.text)).toEqual(['The Boathouse · 9 Dock Rd', 'Annapolis, MD']);
  });

  it('a long street and a long town wrap inside the card, keep every word and the ZIP', () => {
    const ev = { venue: '', venueAddress: '12345 Rolling Hills Country Club Boulevard Northwest Suite 400', venueCity: 'Upper Marlborough Heights Township Estates', venueState: 'MD', venueZip: '20774' };
    const { ops, h } = planInviteCard(ctx(), base(ev), null, null);
    const w = whereOps(ops);
    for (const o of w) expect(o.text.length * CHAR).toBeLessThanOrEqual(INNER);       // no line past the card's inner width
    expect(w.length).toBeGreaterThan(2);                                              // each part wrapped on its own
    const quiet = w.filter((o) => o.quiet).map((o) => o.text).join(' ');
    expect(quiet).toBe('Upper Marlborough Heights Township Estates, MD 20774');
    expect(w.filter((o) => !o.quiet).map((o) => o.text).join(' ')).toBe('12345 Rolling Hills Country Club Boulevard Northwest Suite 400');
    expect(w.filter((o) => o.quiet).at(-1).text).toBe('MD 20774');                    // the ZIP never sits alone
    expect(Number.isFinite(h) && h > 0).toBe(true);
  });

  it('the picture keeps its size: the card is the same width, only taller for two lines', () => {
    const one = planInviteCard(ctx(), base({ venue: '271 Whitaker Rd', venueKind: 'venue' }), null, null);
    const two = planInviteCard(ctx(), base(FULL), null, null);
    expect(two.h - one.h).toBe(3 + 18);              // exactly one more value line
  });
});
