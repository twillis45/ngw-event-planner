// ─── A TEXTED INVITE CARRIES HER OWN LINK TOO (owner GO, 12/5/2026:
// "text-invites-carry-her-link") ────────────────────────────────────────────
// An emailed invite or nudge carries ?rsvp=<code>&g=<token>, so her reply lands
// on her row whatever name she types. A text went out with the shared link, so
// a reply from it was matched by what she typed. Now the send sheets ask the
// server once for the tokens of the guests they may text (commApi.guestLinks),
// and each one-to-one text carries her own link. What must hold:
//   · her text's link is hers; a guest with no token keeps the shared link;
//   · only THIS event's reply link changes: another event's link, a longer
//     code, a link already carrying a token are left as they are;
//   · every one-to-one text in the send sheets passes the tokens; a broadcast
//     (the Updates page's "Text it") keeps the shared link.
// Made-up names, 555-01XX phones.
const fs = require('fs');
const path = require('path');
const { smsHref, herLinkIn, rsvpCodeOf } = require('../inviteBatch');

const CODE = 'kept-guest-code-00001';
const TOKEN = 'MaggieAveryToken_012345';
const URL = `https://events.example.com/r/?rsvp=${CODE}`;
const BODY = `We'd love to have you. Tell us here: ${URL}`;
const M = { id: 'm1', name: 'Margaret Avery', phone: '(555) 010-0101' };
const B = { id: 'b1', name: 'Blake Rivers', phone: '(555) 010-0102' };
const OWN = { code: CODE, links: { m1: TOKEN } };
const textOf = (href) => decodeURIComponent(href.split('?&body=')[1]);

describe('herLinkIn: the JS twin of the server\'s guest_links.her_link_in', () => {
  it('gives this event\'s reply link her token, every time it appears', () => {
    const out = herLinkIn(`${BODY}\nOr: ${URL}&reply=Yes`, CODE, TOKEN);
    expect(out.split(`?rsvp=${CODE}&g=${TOKEN}`).length - 1).toBe(2);
  });
  it('leaves another event\'s link, a longer code, and a link already hers', () => {
    const other = 'https://events.example.com/r/?rsvp=' + 'o'.repeat(22);
    expect(herLinkIn(other, CODE, TOKEN)).toBe(other);
    expect(herLinkIn(`?rsvp=${CODE}x`, CODE, TOKEN)).toBe(`?rsvp=${CODE}x`);
    const hers = herLinkIn(BODY, CODE, TOKEN);
    expect(herLinkIn(hers, CODE, TOKEN)).toBe(hers);
  });
  it('with no token or no code, the words are unchanged', () => {
    expect(herLinkIn(BODY, CODE, '')).toBe(BODY);
    expect(herLinkIn(BODY, '', TOKEN)).toBe(BODY);
  });
  it('reads the code from the checked reply link', () => {
    expect(rsvpCodeOf(URL)).toBe(CODE);
    expect(rsvpCodeOf(`${URL}&x=1`)).toBe(CODE);
    expect(rsvpCodeOf('')).toBe('');
  });
});

describe('smsHref with her token', () => {
  it('her text carries her own link, greeted by name', () => {
    const t = textOf(smsHref(M, BODY, OWN));
    expect(t.startsWith('Hi Margaret, ')).toBe(true);
    expect(t).toContain(`?rsvp=${CODE}&g=${TOKEN}`);
    expect(smsHref(M, BODY, OWN).startsWith('sms:5550100101?&body=')).toBe(true);
  });
  it('a guest without a token, or no tokens at all, keeps the shared link', () => {
    expect(textOf(smsHref(B, BODY, OWN))).not.toContain('&g=');
    expect(textOf(smsHref(M, BODY))).not.toContain('&g=');
    expect(textOf(smsHref(M, BODY, null))).not.toContain('&g=');
  });
});

describe('every one-to-one text passes the tokens; a broadcast does not', () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, '..', '..', '..', p), 'utf8');
  const calls = (src) => [...src.matchAll(/smsHref\(([^)]*)\)/g)].map((m) => m[1].split(',').map((s) => s.trim()));
  it.each(['src/guestsKit/SendSheet.jsx', 'src/guestsKit/TextQueue.jsx'])('%s', (f) => {
    const cs = calls(read(f)).filter((a) => a.length > 1);
    expect(cs.length).toBeGreaterThan(0);
    cs.forEach((a) => expect(a.length).toBe(3));
  });
  it('both send sheets hand the tokens to the text list', () => {
    ['src/guestsKit/SendSheet.jsx', 'src/guestsKit/NudgeSheet.jsx'].forEach((f) => {
      const src = read(f);
      expect(src).toMatch(/useGuestLinks\(/);
      expect(src).toMatch(/<TextQueue[^>]*\bown=\{own\}/);
    });
  });
  it('the Updates page broadcast keeps the shared link', () => {
    expect(read('src/lib/guestUpdatesKit.js')).not.toMatch(/herLinkIn|guestLinks/);
  });
});
