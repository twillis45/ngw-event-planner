// A LATE CHECKLIST STEP IS ASKED AS ONE (owner screenshot, 11/18/2026): the board's
// headline read "Decide the menu." over the late step "walk the kitchen with whoever
// lives there: oven size, refrigerator space, serving dishes, and parking".
import { heroAskFor } from '../heroAsk';

// Since 12/3/2026 (owner OK "Ok all", Guests audit F-14) the card names the step
// in its title and the hero asks it in those words, never "Catch up on this step.".
const late = (task) => ({ id: 'decision:t1', taskId: 't1', decisionId: 't1', category: 'decision', level: 'attention', title: `${task}.` });

test('the kitchen walk-through is not "Decide the menu."', () => {
  const step = 'If it is not at your place, walk the kitchen with whoever lives there: oven size, refrigerator space, serving dishes, and parking';
  const ask = heroAskFor(late(step), {});
  expect(ask).not.toBe('Decide the menu.');
  // The headline names the ACT, kept to HERO_HEAD_MAX (owner 12/16/2026); the condition is not the act. The line under it carries the condition.
  expect(ask).toBe('Walk the kitchen with whoever lives there.');
  expect(heroRecord(late(step), ask)).toContain('If it is not at your place');
  expect(heroRecord(late(step), ask)).not.toMatch(/walk the kitchen/i);
});

// No step of any playbook is headlined by only its leading condition ("If it is not at your place.", "If any child under 4 is coming.").
test('no late step of any playbook is headlined by only its leading condition', () => {
  const { ALL_PLAYBOOKS } = require('../playbooks');
  const COND = /^((?:if|when|before|after|unless|once|while|until|whether)\b[^:,.]*),\s/i;
  const only = [];
  let seen = 0;
  for (const pb of ALL_PLAYBOOKS) for (const t of (pb.tasks || [])) {
    const label = String(t.label || t.task || t.title || '');
    const m = COND.exec(label);
    if (!m) continue;
    seen++;
    const ask = heroAskFor({ taskId: t.id, category: 'decision', title: label + '.', stepTitle: label }, {});
    if (ask.replace(/\.$/, '').toLowerCase() === m[1].toLowerCase()) only.push(`${pb.type}/${t.id}: ${ask}`);
  }
  expect(seen).toBeGreaterThan(5);   // premise: the sweep reaches steps that open with a condition
  expect(only).toEqual([]);
});

test('nor is any other late step read for a topic in its prose', () => {
  expect(heroAskFor(late('Set the budget line for the dessert table'), {})).toBe('Set the budget line for the dessert table.');
  expect(heroAskFor(late('Text the guests the parking map'), {})).toBe('Text the guests the parking map.');
});

test('a real menu decision still asks for the menu', () => {
  expect(heroAskFor({ id: 'food', domain: 'food', title: 'Plan the menu' }, {})).toBe('Decide the menu.');
});

// The same step, arriving bunched with others when time got tight (6:24 PM screenshot).
const bunched = (title, leadIsStep = true) => ({ level: 'attention', category: 'compression', title: title + '.', firstAction: title, leadIsStep, moreCount: 5 });

test('a bunch of late steps led by the kitchen walk is not "Decide the menu." either', () => {
  expect(heroAskFor(bunched('If it is not at your place, walk the kitchen with whoever lives there: oven size, refrigerator space, serving dishes, and parking'), {})).toBe('Catch up on this step.');
});

test('a bunch that comes down to the budget still asks for the budget', () => {
  expect(heroAskFor(bunched('Set your budget', false), {})).toBe('Set your budget.');
});

// Owner's phone, 9:09 PM 11/19/2026: "Plan the menu." over the late allergy
// step. The bunch of late steps reaches the board through eventPlan's rebuild
// of its top action — a field whitelist that has dropped fields five times
// before — and it dropped `leadIsStep`, so the headline fell to the CTA. Driven
// through the REAL engine on a Friendsgiving 3 days out, as the app builds it.
import { eventPlan } from '../../CommandCenter';

const inDays = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
// Row ids are the engine's (`pbt-<event>-<step>`): a row names its step by id,
// and the step's declared target places it (six root causes, cause 1).
const ROW = (id, task, leadDays) => ({ id: `pbt-late-fg-${id}`, week: '2 weeks out', leadDays, task, done: false, owner: '', category: 'planning', phase: 'planning' });
const FG = {
  id: 'late-fg', name: 'My Friendsgiving', type: 'Friendsgiving', date: inDays(3), createdAt: new Date().toISOString(), startTime: '16:00', startTimeSource: 'host',
  venue: "Vida's", guestEstimate: 15, guestCountSource: 'host', guestMode: 'count', totalBudget: 200,
  guests: [], vendors: [], budget: [],
  timeline: [
    ROW('t_model', 'Decide who cooks what: you make the main and friends bring dishes, everything assigned, you cook most of it, or the group orders in', -21),
    ROW('t_allergy_route', 'Tell each cook what to keep out of their dish, for example: "no nuts in the stuffing, please — someone at the table is allergic"', -14),
    ROW('t_kitchen', 'If it is not at your place, walk the kitchen with whoever lives there: oven size, refrigerator space, serving dishes, and parking', -14),
  ],
};

test('the bunch of late steps reaches the board still saying it is led by a step', () => {
  const late = (eventPlan(FG).nextActions || []).find((a) => a && a.category === 'compression');
  expect(late).toBeTruthy();
  expect(late.leadIsStep).toBe(true);
  // FG was made today, so its steps closed before the plan existed: due now, not behind (owner 12/18/2026, review F3).
  expect(heroAskFor(late, FG)).toBe('Do this step now.');
});

// Same screenshot: the card read '…for example: "no nuts in the stuffing,
// please — someone at the table is allergic' with no closing quote. heroRecord
// stripped a quote from BOTH ends of every title, which is right only for a
// title that is wholly quoted (Resolve "Sit-down or buffet").
import { heroRecord } from '../heroAsk';

test('a quote that closes an example stays; a wholly quoted name loses its quotes', () => {
  const step = 'Tell each cook what to keep out of their dish, for example: "no nuts in the stuffing, please — someone at the table is allergic".';
  expect(heroRecord({ title: step }, 'Catch up on this step.')).toBe('Tell each cook what to keep out of their dish, for example: "no nuts in the stuffing, please — someone at the table is allergic"');
  expect(heroRecord({ title: 'Resolve "Sit-down or buffet".' }, 'Choose how the food is served.')).toBe('Sit-down or buffet');
});

// A PLAN MADE TODAY IS NOT BEHIND (review of 71c9e5bbb, F3): a step whose window closed before the plan existed is due now, not late.
// The hero's headline must not say "Catch up" (a blame) over it; a step the one verdict calls late still does.
describe('the headline over a step nothing has made late', () => {
  const { playbookChecklist } = require('../playbooks');
  const { eventPlan } = require('../../CommandCenter');
  const { useFrozenClock, daysFromNow } = require('../../testUtils/frozenClock');
  useFrozenClock();
  const plan = (createdAgo) => {
    const ev = { id: 'hx', name: 'Day Party', type: 'Day Party', date: daysFromNow(10), guestMode: 'count', guestEstimate: 20, guestCountSource: 'host', guests: [],
      venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', startTime: '14:00', startTimeSource: 'host', totalBudget: 800, budget: [], vendors: [], createdAt: daysFromNow(-createdAgo) };
    const rows = playbookChecklist(ev) || [];
    return { ...ev, timeline: rows.map((r) => ({ id: r.id, task: r.task, leadDays: r.leadDays, week: r.week, category: r.category, done: false })) };
  };
  const lead = (ev) => (eventPlan(ev).nextActions || []).find((a) => a && a.category === 'compression' && a.leadIsStep);
  test('made today: it does not say catch up', () => {
    const ev = plan(0);
    const a = lead(ev);
    expect(a).toBeTruthy();
    expect(heroAskFor(a, ev)).toBe('Do this step now.');
  });
  test('made long ago: the late step still says catch up', () => {
    const ev = plan(60);
    const a = { category: 'compression', leadIsStep: true, title: 'Book the DJ.', dueInDays: -18, stepRowId: 'pbt-hx-t_bookdj' };
    expect(heroAskFor(a, ev)).toBe('Catch up on this step.');
  });
});

// A condition that fits WITH its act stays on the headline; only a condition that would be cut at a word gives way to the act.
// And five steps authored act-first speak their act in the headline (Opus review 12/24/2026).
describe('a leading condition and the authored act-first steps', () => {
  const { ALL_PLAYBOOKS } = require('../playbooks');
  const headline = (type, id) => {
    const t = ALL_PLAYBOOKS.find((p) => p.type === type).tasks.find((x) => x.id === id);
    const label = String(t.label || t.task || t.title);
    return heroAskFor({ taskId: t.id, category: 'decision', title: label + '.', stepTitle: label }, {});
  };
  test.each([
    ['Quinceañera', 't_church', 'If holding a Mass, book the parish and priest.'],
    ['Couples Trip', 't_cruise_extras', 'Before you book, ask what is not in the fare.'],
  ])('%s %s keeps its condition when condition and act fit together', (type, id, ask) => { expect(headline(type, id)).toBe(ask); });
  test.each([
    ['Couples Trip', 't_insure_cfar', 'Check what Cancel For Any Reason pays before you add it.'],
    ['Couples Trip', 't_surprise_confirm', 'Confirm your partner is free and wants to go before you pay.'],
    ['Couples Trip', 't_cancel_policy', 'Check a rental’s cancellation policy before you pay.'],
    ['Repast', 't_dishes_word', 'Thank each cook when you hand a dish back.'],
    ['Retirement Party', 't_surprise_guest', 'Book travel and a quiet hold spot for any surprise guest.'],
  ])('%s %s names its act', (type, id, ask) => { expect(headline(type, id)).toBe(ask); });
});
