// SHARING THE COST (4.15). The words are the owner-approved ones (wave3 WORDING-batch1b, Part 3); every figure is
// the host's own, nothing is added up, and one reader (lib/costSharing) feeds every surface.
import fs from 'fs';
import path from 'path';
import { costShare, costSharingSummary, shareGuestLines, shareListLine, shareSaysLine, shareStepNote, SHARE_WORDS } from '../costSharing';
import { draftInvite } from '../doItForMe';
import { lateChange, lateChangeText, withToldFacts } from '../lateChange';
import { playbookChecklist } from '../playbooks';
import { stepTargetFor } from '../stepTarget';

const ADULT = { label: 'Working adults', amount: 50 };
const STUDENT = { label: 'Students', amount: 20 };
const ELDER = { label: 'Elders', amount: null };
const EV = (cs, extra = {}) => ({
  id: 'ev-share', type: 'Family Reunion', name: 'Family reunion weekend', date: '2027-06-19', isDestination: true,
  hostName: 'Rosa', costSharing: cs, ...extra,
});
const POOL = (tiers, more = {}) => ({ mode: 'pooled-dues', tiers, ...more });

// THE GUEST RULE IS WRITTEN TWICE (here and rsvp._cost_sharing): one file of cases holds both to it.
const CASES = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'backend/tests/fixtures/share_guest_cases.json'), 'utf8')).cases;

describe('the same guest rule as the server', () => {
  test.each(CASES.map((c) => [c.name, c]))('%s', (_n, c) => {
    const hers = EV(c.cs, { isDestination: c.trip !== false });
    expect(shareGuestLines(hers, 'Rosa')).toEqual(c.lines);
    // The guest's phone holds only what the server sent, and reads the same lines from it.
    expect(shareGuestLines({ rosterUnknown: true, costSharing: c.sent || undefined }, 'Rosa')).toEqual(c.lines);
  });
});

describe('what guests read', () => {
  test('one amount, with how often and why', () => {
    expect(shareGuestLines(EV(POOL([ADULT])), 'Rosa')).toEqual(['We’re sharing the cost: $50 a person.']);
    expect(shareGuestLines(EV(POOL([ADULT], { cadence: 'monthly', reason: 'So Grandma can come.' })), 'Rosa'))
      .toEqual(['We’re sharing the cost: $50 a person, monthly.', 'So Grandma can come.']);
  });
  test('several groups: nothing until she answers, then every priced group or none', () => {
    const ev = (showGroups) => EV(POOL([ADULT, STUDENT, ELDER], { cadence: 'monthly', showGroups }));
    expect(shareGuestLines(ev(undefined), 'Rosa')).toEqual([]);
    expect(shareGuestLines(ev(true), 'Rosa')).toEqual(['We’re sharing the cost, monthly:', 'Working adults: $50 a person', 'Students: $20 a person']);
    expect(shareGuestLines(ev(false), 'Rosa')).toEqual(['We’re sharing the cost. Rosa will tell you your share.']);
  });
  test('one priced group among others is not "everyone": it counts as several', () => {
    expect(costShare(EV(POOL([ADULT, ELDER]))).one).toBe(null);
  });
  test('the guest’s cut-down payload (no amounts, keep them off) still says the line', () => {
    const remote = { rosterUnknown: true, costSharing: { mode: 'pooled-dues', several: true, showGroups: false } };
    expect(shareGuestLines(remote, 'Rosa')).toEqual(['We’re sharing the cost. Rosa will tell you your share.']);
  });
  test('her figure is printed as typed, cents and thousands included', () => {
    expect(costShare(EV(POOL([{ label: 'All', amount: 1250.5 }]))).one).toBe('$1,250.50');
  });
  test('nothing for "everyone covers their own", no amount, or a local party', () => {
    for (const ev of [EV({ mode: 'self-pay', tiers: [ADULT] }), EV(POOL([ELDER])), EV(POOL([ADULT]), { isDestination: false })]) {
      expect(shareGuestLines(ev, 'Rosa')).toEqual([]);
      expect(shareListLine(ev)).toBe(null);
      expect(shareSaysLine(ev)).toBe(null);
    }
  });
});

describe('the invite message, every voice', () => {
  test.each(['as-written', 'tighter', 'warmer', 'playful', 'formal'])('%s carries the share', (voice) => {
    const { body } = draftInvite(EV(POOL([ADULT])), null, { voice, rsvpUrl: 'https://example.com/?rsvp=x' });
    expect(body).toContain('We’re sharing the cost: $50 a person.');
    expect(draftInvite(EV({ mode: 'self-pay' }), null, { voice }).body).not.toMatch(/sharing the cost/);
  });
});

describe('what she sees', () => {
  // REVIEW w3-415 round 2, B: her own cents, on the same screen as the invite's line.
  test.each([[12.5, '$12.50'], [0.4, '$0.40'], [50, '$50']])('the top line says %s as %s', (amount, said) => {
    const ev = EV(POOL([{ label: 'All', amount }]));
    expect(costSharingSummary(ev).headline).toBe(`Ongoing pool — 1 contribution tier, ${said}.`);
    expect(shareSaysLine(ev)).toBe(`Your invite says this: ${said} a person.`);
  });
  test('the guest list and the screen', () => {
    expect(shareListLine(EV(POOL([ADULT], { cadence: 'monthly' })))).toBe('Everyone’s share: $50 a person, monthly');
    expect(shareListLine(EV(POOL([ADULT, STUDENT, ELDER], { cadence: 'monthly' })))).toBe('Shares: Working adults $50, Students $20, monthly');
    expect(shareSaysLine(EV(POOL([ADULT])))).toBe('Your invite says this: $50 a person.');
    expect(SHARE_WORDS.typeAmount).toBe('Type an amount to put it on your invite.');
    expect(SHARE_WORDS.reasonSeen).toBe('Guests will see this on your invite.');
  });
  test('the checklist step, its line, and no invented due date', () => {
    const ev = EV(POOL([ADULT], { cadence: 'monthly' }));
    const step = playbookChecklist(ev).find((r) => r.task === 'Collect everyone’s share');
    expect(step).toMatchObject({ leadDays: null, dueInDays: null });
    expect(shareStepNote(ev, step)).toBe('$50 a person, monthly. It isn’t counted in your spending.');
    expect(stepTargetFor(ev, step)).toBe(null);
    expect(playbookChecklist(EV({ mode: 'self-pay' })).some((r) => r.task === 'Collect everyone’s share')).toBe(false);
  });
});

describe('an amount changed after the invites went out', () => {
  const sent = EV(POOL([ADULT]), { invitesSentAt: '2027-01-02T00:00:00Z' });
  const change = (ev, patch) => ({ ...ev, ...withToldFacts(ev, patch) });
  test('says the share changed, and the text carries the new figure', () => {
    const after = change(sent, { costSharing: POOL([{ ...ADULT, amount: 60 }]) });
    expect(lateChange(after)).toMatchObject({ line: 'The share changed since your invites went out.', short: 'Tell them the new share' });
    const text = lateChangeText(after);
    expect(text).toContain('We\'re sharing the cost: $60 a person.');
    expect(text).not.toContain('It\'s now');
  });
  // REVIEW w3-415 must-fix 1 and 2: flag only what a guest would now READ differently.
  const STUDENTS_TOO = (more) => POOL([ADULT, STUDENT], more);
  test.each([
    ['a second group she has not answered for', STUDENTS_TOO()],
    ['the amount cleared', POOL([{ ...ADULT, amount: null }])],
    ['why the pool exists', POOL([ADULT], { reason: 'So Grandma can come.' })],
  ])('says nothing: %s', (_n, costSharing) => {
    expect(lateChange(change(sent, { costSharing }))).toBe(null);
  });
  test('kept off: a hidden amount or how often says nothing, the line is the one they have', () => {
    const off = EV(STUDENTS_TOO({ showGroups: false }), { invitesSentAt: '2027-01-02T00:00:00Z' });
    expect(lateChange(change(off, { costSharing: STUDENTS_TOO({ showGroups: false, cadence: 'monthly', tiers: [{ ...ADULT, amount: 60 }, STUDENT] }) }))).toBe(null);
  });
  test('what they were told is kept through a quiet change: shown later it is flagged, put back it is not', () => {
    const quiet = change(sent, { costSharing: STUDENTS_TOO() });
    const shown = change(quiet, { costSharing: STUDENTS_TOO({ showGroups: true }) });
    expect(lateChange(shown)).toMatchObject({ words: ['share'] });
    expect(lateChangeText(shown)).toContain('Students: $20 a person');
    expect(lateChange(change(quiet, { costSharing: POOL([ADULT]) }))).toBe(null);
  });
  test('a day change beside a share that now says nothing keeps to the day', () => {
    const after = change(sent, { date: '2027-06-26', costSharing: STUDENTS_TOO() });
    expect(lateChange(after)).toMatchObject({ words: ['day'] });
  });
  // REVIEW w3-415 round 2, A: a pool turned on after the invites went out still flags its later changes.
  test('the pool turned on after the invites: $50 changed to $60 is flagged', () => {
    const before = EV({ mode: 'self-pay' }, { invitesSentAt: '2027-01-02T00:00:00Z' });
    const on = change(before, { costSharing: POOL([ADULT]) });
    const raised = change(on, { costSharing: POOL([{ ...ADULT, amount: 60 }]) });
    expect(lateChange(raised)).toMatchObject({ words: ['share'] });
  });
  test('switching back to "everyone covers their own" flags nothing', () => {
    expect(lateChange(change(sent, { costSharing: { mode: 'self-pay', tiers: [ADULT] } }))).toBe(null);
  });
});
