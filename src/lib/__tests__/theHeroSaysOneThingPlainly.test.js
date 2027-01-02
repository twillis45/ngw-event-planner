// ─── THE HERO SAYS ONE THING, PLAINLY (owner OK "Ok all", 12/3/2026) ─────────
// Guests audit rows F-14, F-15, F-16, F-25; renders: artifact FmmT5RHB5jkhUPdRrKqKi5.
// The owner's Football Watch Party phone (12/3, 12:01 AM EST) showed a late step
// that was late three times and asked twice:
//   "Catch up on this step." / "Mostly on course — time got tight, and spending
//   is past your number. Worth a look today." / "3 days past its window" /
//   Resolve "Group text invite; assign snacks/drinks if potluck". /
//   "Overdue by 3 days. The steps after it wait on it." / [Open the invite]
// …and "Go with super Bowl", "the plan's been running on my pick", and "I'll skip
// phases…". One headline (UX_12), host words (UX_06); the engine's picks and the
// invite's routing are unchanged.
import { _selectEventNextActionInner } from '../../CommandCenter';
import { heroAskFor } from '../heroAsk';
import { taskDueLabel } from '../taskLead';
import { heroStatusLine } from '../heroStatusLine';
import { COMPRESSION_META } from '../workflowCompression';
import { goWithLabel } from '../partPaths';
import { playbookChecklist, playbookDecisionBoard, ALL_PLAYBOOKS } from '../playbooks/index';
import { localISO } from '../dates';

const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return localISO(d); };
const wp = (extra = {}) => ({
  id: 'wp', name: 'Football Watch Party', type: 'Watch Party', date: iso(4), createdAt: iso(-30),
  startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  venueCity: 'Springfield, VA', venueKind: 'home', totalBudget: 600,
  guestMode: 'list', guests: [{ id: 'g1', name: 'Avery Lane', rsvp: '' }], ...extra,
});
const stepRow = (ev, taskId) => (playbookChecklist(ev) || []).find((r) => r.provenance && r.provenance.taskId === taskId);

describe('a late step leads as itself', () => {
  const base = wp();
  const row = stepRow(base, 't_invite');
  const ev = { ...base, timeline: [{ ...row, done: false }] };
  const card = _selectEventNextActionInner(ev);

  test('premise: the invite step is 3 days late and leads', () => {
    expect(row).toBeTruthy();
    expect(card.taskId).toBe(row.id);
  });

  test('the step names itself; no "Resolve" around a step', () => {
    expect(card.title).toBe('Send the invite.');
  });

  test('the hero asks the step, not "Catch up on this step."', () => {
    expect(heroAskFor(card, ev)).toBe('Send the invite.');
  });

  test('lateness is said once: no "Overdue by" in the consequence', () => {
    expect(card.consequence).toBe('The steps after it wait on it.');
  });

  test('the label says how late in plain words', () => {
    expect(taskDueLabel(row, ev)).toBe('3 days late');
  });

  test('the action keeps the invite routing', () => {
    // 4119f705f (owner 12/16): the button names the act, "Send the invite"; it still lands on the invite.
    expect(card.primaryCta || card.ctaLabel).toBe('Send the invite');
    expect(card.primaryRoute).toEqual({ focusField: 'guests-invites' });
  });
});

describe('the status line under the hero', () => {
  test('a late-step hero has no status line', () => {
    expect(heroStatusLine({ heroIsLateStep: true, overBy: 244, compressed: true })).toEqual({ text: null });
  });
  test('a decision hero running on our pick says only that', () => {
    expect(heroStatusLine({ heroSpeaksThisOverdue: true, assurance: 'The plan uses our pick until you change it. Nothing else changes.', overBy: 244, compressed: true }))
      .toEqual({ text: 'The plan uses our pick until you change it. Nothing else changes.', joinedAssurance: true });
  });
  // The combined review (1/2/2027): put back to the old code, nothing failed.
  test('over budget with a step on the card, a late call on our pick still says its line', () => {
    const assurance = 'The plan uses our pick until you change it. Nothing else changes.';
    expect(heroStatusLine({ heroSpeaksThisOverdue: true, assurance, overBy: 244, heroHasStep: true }))
      .toEqual({ text: assurance, joinedAssurance: true });
  });
  test('otherwise one plain fact, with no verdict and no call to action', () => {
    const r = heroStatusLine({ overBy: 244, fmt: (n) => `$${n}` });
    expect(r.text).toBe('Expected costs are $244 over your budget.');
    expect(r.text).not.toMatch(/Mostly on course|Worth a look/);
  });
  test('late decisions and a close date, in plain words (WM5 wording, 12/10/2026: "slid past", not "are late")', () => {
    expect(heroStatusLine({ overdueDecisions: 3, compressed: true }).text).toBe('A few decisions slid past their dates, and the date is close.');
    expect(heroStatusLine({ overdueDecisions: 1 }).text).toBe('One decision slid past its date.');
  });
  test('a late-step hero withholds the line even with nothing to suppress (no calm line under it)', () => {
    expect(heroStatusLine({ heroIsLateStep: true })).toEqual({ text: null });
  });
  test('a budget hero is not told about spending twice', () => {
    expect(heroStatusLine({ heroIsBudget: true, overBy: 205, compressed: true }).text).toBe('The date is close.');
  });
  test('nothing to say falls through', () => {
    expect(heroStatusLine({})).toBeNull();
  });
});

describe('a call the plan is running on', () => {
  const board = playbookDecisionBoard(wp());
  const late = (board.open || []).filter((r) => r.status === 'overdue');

  test('premise: open calls are late', () => {
    expect(late.length).toBeGreaterThan(0);
  });
  test('"our pick", never "my pick"', () => {
    for (const r of late) {
      if (!r.assurance) continue;
      expect(r.assurance).not.toMatch(/\bmy\b/i);
      expect(r.assurance).toMatch(/our pick/);
    }
    expect(late.some((r) => r.assurance === 'The plan uses our pick until you change it. Nothing else changes.')).toBe(true);
  });
  test('the reason says "N days late", never "past its window"', () => {
    for (const r of late) expect(String(r.rankReason || '')).not.toMatch(/past its window/);
  });
});

test('the timeline copy does not speak as "I"', () => {
  for (const meta of Object.values(COMPRESSION_META)) {
    for (const s of [meta.headline, meta.sub]) expect([s, /\b(I|I'll|I’ll|I'm|my)\b/.test(String(s))]).toEqual([s, false]);
  }
});

describe('"Go with" keeps a name’s capitals', () => {
  test.each([
    ['Super Bowl', 'Go with Super Bowl'], ['March Madness', 'Go with March Madness'],
    ['NFL Playoffs', 'Go with NFL Playoffs'], ['Living-room TV', 'Go with living-room TV'],
    // a statement too long for one phone line is "our pick", never a cut sentence (12/10/2026)
    ['Host feeds, guests bring drinks', 'Go with our pick'],
  ])('%s', (pick, said) => expect(goWithLabel(pick)).toBe(said));
});

describe('a potluck half is its own step, shown only for a potluck', () => {
  const tasks = (type, foodChoices) => (playbookChecklist({ id: 'e', type, date: iso(30), guestMode: 'list', guests: [], foodChoices }) || []).map((r) => r.task);

  test('Watch Party: the invite is one step', () => {
    expect(tasks('Watch Party', {})).toContain('Send the invite');
  });
  test('Watch Party default (guests bring drinks): ask who brings the drinks', () => {
    const t = tasks('Watch Party', {});
    expect(t).toContain('Ask who’s bringing the drinks');
    expect(t).not.toContain('Ask who’s bringing snacks and drinks');
  });
  test('Watch Party potluck: ask who brings snacks and drinks', () => {
    const t = tasks('Watch Party', { potluck: 'Potluck snacks' });
    expect(t).toContain('Ask who’s bringing snacks and drinks');
    expect(t).not.toContain('Ask who’s bringing the drinks');
  });
  test('Watch Party, host provides all: no ask', () => {
    expect(tasks('Watch Party', { potluck: 'Host provides all' }).filter((x) => /^Ask who/.test(x))).toEqual([]);
  });
  test('Backyard BBQ (Get-Together): invite, and the ask follows the potluck answer', () => {
    expect(tasks('Get-Together', {})).toEqual(expect.arrayContaining(['Send the invite', 'Ask who’s bringing the drinks']));
    expect(tasks('Get-Together', { potluck: 'Potluck sides' })).toContain('Ask who’s bringing sides and drinks');
    expect(tasks('Backyard BBQ', { potluck: 'Host provides all' }).filter((x) => /^Ask who/.test(x))).toEqual([]);
  });
  test('Game Night: the category ask only for a potluck', () => {
    expect(tasks('Game Night', {}).filter((x) => /^Ask who/.test(x))).toEqual([]);
    expect(tasks('Game Night', { food_model: 'Potluck (guests bring a dish)' })).toContain('Ask who’s bringing what, by category');
  });
  test('Card Party: the category ask when guests bring dishes', () => {
    expect(tasks('Card Party', {})).toContain('Ask who’s bringing what, by category');
    expect(tasks('Card Party', { food_model: 'Host provides the spread' }).filter((x) => /^Ask who/.test(x))).toEqual([]);
  });
});

test('no step names "if potluck": the condition is a whenChoice, not words', () => {
  const offenders = [];
  for (const pb of ALL_PLAYBOOKS) {
    for (const t of (pb.tasks || [])) if (/\bif potluck\b/i.test(String(t.label || ''))) offenders.push(`${pb.type}: ${t.label}`);
  }
  expect(offenders).toEqual([]);
});
