// THE INVITE'S RULES HAVE ONE HOME (owner-approved invite renders, frame 7a,
// 12/4/2026). Plus-ones, kids, mailing addresses, gifts and the reply-by date
// are one list, read from lib/inviteRules: the Rules page edits them, Your
// invite's Rules row sums them up, and no other kit page edits a rule. The
// reply-by date moved off the design page ("Replies by moves", open item 5).
//
// The sweep reads every kit page's source, so a rule editor added back to any
// of them fails here, not only on the one page that had it.
import fs from 'fs';
import path from 'path';
import { INVITE_RULES, ruleAnswer, rulesSummary, ruleChoices } from '../inviteRules';

const ev = (o = {}) => ({ id: 'e1', type: 'Dinner Party', date: '2026-12-20', ...o });

test('the rules, in the render’s order and words', () => {
  expect(INVITE_RULES.map((r) => [r.key, r.label])).toEqual([
    ['plus', 'Plus-ones'], ['kids', 'Kids'], ['addr', 'Mailing addresses'], ['gift', 'Gifts'], ['reply', 'Replies by'],
  ]);
});

test('each rule answers in plain words, set or not', () => {
  const set = ev({ plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-12' });
  expect(INVITE_RULES.map((r) => ruleAnswer(set, r.key))).toEqual(['Welcome', 'Welcome', 'Not asked', 'None', 'Saturday, December 12']);
  const other = ev({ plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', collectAddresses: true, giftWish: { mode: 'registry', detail: '' } });
  expect(INVITE_RULES.map((r) => ruleAnswer(other, r.key))).toEqual(['Not this time', 'Adults only', 'Asked', 'Registry link', 'Not set']);
  expect(INVITE_RULES.map((r) => ruleAnswer(ev(), r.key))).toEqual(['Not set', 'Not set', 'Not asked', 'None', 'Not set']);
  // An older gift choice keeps its own name (guestEdits LEGACY_GIFT).
  expect(ruleAnswer(ev({ giftWish: { mode: 'charity', detail: 'x' } }), 'gift')).toBe('A donation');
});

test('the Rules row sums them up the way the render does', () => {
  expect(rulesSummary(ev({ plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: '2026-12-12' })))
    .toBe('Plus-ones yes · Kids yes · Replies by Dec 12');
  expect(rulesSummary(ev({ plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', giftWish: { mode: 'no_gifts' } })))
    .toBe('No plus-ones · Adults only · No gifts');
  expect(rulesSummary(ev())).toBe('Plus-ones, kids, gifts and a reply-by date');
});

test('each choice saves through the shared edit, word for word', () => {
  const kids = ruleChoices(ev(), 'kids');
  expect(kids.map((c) => c.label)).toEqual(['Welcome', 'Adults only']);
  expect(kids[1].edit()).toEqual({ patch: { kidsPolicy: 'adults_only' }, msg: 'Adults-only — the RSVP page won’t ask about kids.' });
  expect(ruleChoices(ev(), 'addr').map((c) => [c.label, c.edit().patch])).toEqual([['Ask for them', { collectAddresses: true }], ['Don’t ask', { collectAddresses: false }]]);
  expect(ruleChoices(ev({ giftWish: { mode: 'charity' } }), 'gift').map((c) => c.label)).toEqual(['None', 'No gifts, please', 'Registry link', 'A donation']);
  expect(ruleChoices(ev(), 'plus').find((c) => c.on)).toBeUndefined();
  expect(ruleChoices(ev({ plusOnePolicy: 'plus_one_ok' }), 'plus').find((c) => c.on).label).toBe('Welcome');
});

// THE SWEEP: every page in the guests kit. Only the Rules page builds a rule's
// edit. One named exception: Guests' first-run questions ("Can guests bring
// someone?", "Are kids welcome?", "When should replies be in by?") ask each
// once, before there is an invite, through the same shared edits. Any other
// page that edits a rule fails here.
const KIT = path.join(__dirname, '..', '..', 'guestsKit');
const RULE_EDITS = /\b(plusOneEdit|kidsEdit|addressesEdit|giftEdit|giftDetailEdit|replyByEdit|clearReplyByEdit|ruleChoices)\b/;
test('no kit page but the Rules page edits a rule', () => {
  const pages = fs.readdirSync(KIT).filter((f) => /\.jsx?$/.test(f));
  expect(pages).toContain('InviteRulesPage.jsx');
  const editing = pages.filter((f) => RULE_EDITS.test(fs.readFileSync(path.join(KIT, f), 'utf8')));
  expect(editing).toEqual(['GuestsPage.jsx', 'InviteRulesPage.jsx']);
  // And there, only inside its first-run question cards.
  const guests = fs.readFileSync(path.join(KIT, 'GuestsPage.jsx'), 'utf8');
  const lines = guests.split('\n').filter((l) => RULE_EDITS.test(l) && !/^import /.test(l));
  expect(lines.length).toBeGreaterThan(0);
  const cards = guests.slice(guests.indexOf('export function QuestionCard'), guests.indexOf('/** Your answers'));
  lines.forEach((l) => expect(cards).toContain(l));
});

test('the reply-by date is not on the design page', () => {
  const src = fs.readFileSync(path.join(KIT, 'InviteDesignPage.jsx'), 'utf8');
  expect(src).not.toMatch(/rsvpDeadline|Replies by|data-reply-by/);
});
