// ─── EVERY GUEST SURFACE COUNTS ONE WAY (Guests path audit, 12/3/2026) ──────
// F-09 / F-10 on one plan (fixtures/guestsAuditSeed): the board said "2
// confirmed · 7 replies still out", the kit "6 haven't replied", the nudge
// button "the 3 who haven't replied"; the path said the invite was "Not sent
// yet" while the invite page said it "went out". UX_11 rule 12: one source per
// number. One reader (lib/guestTally) and one vocabulary:
//   coming       people (a +1 is a person), "2 coming"
//   maybe        people, "1 maybe"
//   haven't replied  invitations still unanswered, "6 haven't replied"
//   to nudge     the ones of those she can reach, "the 3 you can reach"
// Each pairing of surfaces is checked against the hand count (AUDIT_TRUTH).
// The audit's plan (fixtures/guestsAuditSeed.json, which the hostv2 e2e specs
// read too): 12 made-up guests reproducing the audit's counts. `plan` has
// invite records on some guests but no invitesSentAt; `allInvited` has it out
// to everyone. `truth` is the hand count every surface must agree on.
import SEED from './fixtures/guestsAuditSeed.json';
const copy = (x) => JSON.parse(JSON.stringify(x));
const auditPlan = (over = {}) => ({ ...copy(SEED.plan), ...over });
const auditPlanAllInvited = () => copy(SEED.allInvited);
const T = SEED.truth;
import { attendanceBand } from '../playbooks';
import { guestsHeadline } from '../sectionHeadlines';
import { guestPathState, guestPath } from '../guestPath';
import { lateInvite } from '../guestRows';
import { invitesOut } from '../taskEngine';

const now = new Date('2026-12-03T12:00:00');
const num = (text, phrase) => { const m = String(text || '').match(new RegExp('(\\d+) ' + phrase)); return m ? Number(m[1]) : null; };

describe('the board and the kit say the same numbers', () => {
  test('the board: people coming, maybe, and invitations not replied, each once', () => {
    expect(attendanceBand(auditPlan()).because).toBe(`${T.comingPeople} coming · ${T.maybe} maybe · ${T.notReplied} haven’t replied`);
  });
  test('the kit: the same three numbers, in the same words', () => {
    const h = guestsHeadline(auditPlan(), { now });
    expect(h.figure).toBe(`${T.comingPeople} of ${T.planned} coming`);
    expect(h.sub.startsWith(`${T.maybe} maybe · ${T.notReplied} haven’t replied`)).toBe(true);
  });
  test('board and kit agree on who hasn’t replied and who is coming', () => {
    const b = attendanceBand(auditPlan()).because;
    const h = guestsHeadline(auditPlan(), { now });
    expect({ board: num(b, 'haven’t replied'), kit: num(h.sub, 'haven’t replied') }).toEqual({ board: T.notReplied, kit: T.notReplied });
    expect({ board: num(b, 'coming'), kit: num(h.figure, 'of') }).toEqual({ board: T.comingPeople, kit: T.comingPeople });
  });
});

describe('the nudge says who it reaches, never a second "haven’t replied"', () => {
  test('everyone invited: the button names the ones it can reach', () => {
    const s = guestPathState(auditPlanAllInvited(), { now });
    const a = guestPath(s, '').action;
    expect(s.toNudge).toBe(T.reachableNotReplied);
    expect(a.label).toBe(`Nudge the ${T.reachableNotReplied} you can reach`);
    // A number beside "haven't replied" anywhere is the one count.
    const n = num(a.label, 'who haven’t replied');
    expect(n === null || n === T.notReplied).toBe(true);
  });
});

describe('the invite is out, or not, in one reading', () => {
  test('the path and the invite page agree on whether the invite went out', () => {
    const ev = auditPlan();
    const late = lateInvite(ev);                 // "… were added after your invite went out"
    const s = guestPathState(ev, { now });
    expect({ path: s.sent, out: invitesOut(ev), invitePage: !!late }).toEqual({ path: true, out: true, invitePage: true });
  });
  test('the path does not say "Not sent yet" once anyone has the invite', () => {
    const s = guestPathState(auditPlan(), { now });
    const step = guestPath(s, '').steps.find((x) => x.k === 'invite');
    expect(step.val).not.toBe('Not sent yet');
  });
});
