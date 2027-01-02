// THE WORDING SHEET OF 1/2/2027 ("Yes"): each approved line, read where the host or a guest reads it.
import * as pb from '../playbooks';
import { PLAN_PANEL_COPY } from '../planProgress';
import { guestRainMessage } from '../weather';
import { VENUE_KINDS } from '../venueFor';
import { hostSpending } from '../hostSpending';
import { TOOLS } from '../orchestratorTools';
import { venuePathState, placeRowValue, foodPathState, FOOD_PART, VENUE_PART, moneyPathState, MONEY_PART } from '../partPaths';
import { creationDisclosure } from '../passGate';
import { boardDecisionND } from '../decisionND';

import { moneyFigures, moneyBar, moneyText, leftWords } from '../moneyFigures';
import { budgetHeroCopy, planHeadroomLine } from '../budgetCopy';
import { answerPlanQuestion } from '../askPlan';

const ev = (type, extra = {}) => ({ id: 'e', type, date: '2027-06-12', guestCount: 20, guestMode: 'count', guestCountLocked: true, guests: [], vendors: [], foodChoices: {}, ...extra });
const optionsOf = (d) => (d.options || []).map((o) => String((o && (o.value || o.label)) || o));
const AT = { venue: 'Juniper Table', venueKind: 'venue', venueType: 'restaurant', venueConfirmed: true };
const iso = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('Q2: the foot of What’s counted says Basics', () => {
  expect(PLAN_PANEL_COPY.foot).toBe('Basics are what your plan has to settle.');
});

test('Q4: a plan with no alcohol keeps no alcohol word on a gear or supply note', () => {
  const ALCOHOL = /\bbar\b|\bbeer|\bwine\b|champagne|mimosa|liquor|alcohol|bubbly|whiskey|booze|cocktail(?! (napkin|pick|sauce|table))/i;
  const bad = new Set();
  let dry = 0;
  for (const p of pb.ALL_PLAYBOOKS) {
    const call = (p.decisions || []).find((d) => d.drinksCall === true);
    if (!call) continue;
    const supply = new Set((p.purchases || []).filter((x) => !['food', 'beverage'].includes(x.category) || x.id === 'p_ice').map((x) => x.id));
    for (const o of optionsOf(call)) {
      const others = (p.decisions || []).filter((d) => d !== call).flatMap((d) => optionsOf(d).map((x) => ({ [d.id]: x })));
      for (const picks of [{}, ...others]) {
        const off = ev(p.type, { foodChoices: { ...picks, [call.id]: o } });
        if (!pb.barOff(off)) break;
        dry += 1;
        for (const i of ((pb.playbookCapacity(off) || {}).items || [])) if (ALCOHOL.test(i.note)) bad.add(`${p.type} gear: ${i.note}`);
        const plan = pb.playbookFoodPlan(off);
        for (const l of ((plan && plan.list) || []).filter((x) => supply.has(x.id))) {
          if (ALCOHOL.test(String(l.note || ''))) bad.add(`${p.type} ${l.id}: ${l.note}`);
          if (ALCOHOL.test(String(l.item || ''))) bad.add(`${p.type} ${l.id} name: ${l.item}`);
        }
      }
    }
  }
  expect(dry).toBeGreaterThan(50);
  // The five found outside the first list were approved for cutting on 1/2/2027.
  expect([...bad]).toEqual([]);
});

test('Q4: the two toast moments and the two saved notes read as approved', () => {
  const off = (type) => {
    const p = pb.getPlaybook(type);
    const call = p.decisions.find((d) => d.drinksCall === true);
    return ev(type, { foodChoices: { [call.id]: optionsOf(call).find((o) => pb.barOff(ev(type, { foodChoices: { [call.id]: o } }))) } });
  };
  expect(pb.playbookHeartMoments(off('Engagement Party'))).toContain('The glasses are filled, the room gets quiet, and the toast lands perfectly.');
  expect(pb.playbookHeartMoments(off('Anniversary'))).toContain('The glasses are filled, the room goes quiet, and everyone looks at them.');
  const notes = (type) => pb.playbookCapacity(off(type)).items.map((i) => i.note);
  expect(notes('Engagement Party')).toContain('A table of its own keeps the line out of the kitchen.');
  for (const t of ['Engagement Party', 'Retirement Party']) expect(notes(t)).toContain('One for soda and seltzer, one for the sparkling drinks — separate from drink ice.');
});

test('Q10: a guest of a rain-or-shine party reads the approved line, and no promised plan', () => {
  const m = guestRainMessage({ name: 'Maya at 40', venue: 'The Hall', rainPlan: 'Rain or shine' });
  expect(m).toContain('We’re on, rain or shine. Please dress for the weather.');
  expect(m).not.toMatch(/send the plan|still on/);
  expect(guestRainMessage({ venue: 'The Hall' })).toMatch(/send the plan before you leave/);
});

describe('Q11: the meal at a restaurant', () => {
  const at = ev('Birthday', AT);
  test('the confirmation names a restaurant', () => {
    const k = VENUE_KINDS.find((x) => x.value === 'restaurant');
    expect(k.msg).toBe('Confirmed: the party is at a restaurant.');
    expect(k.sheetMsg).toBe('Confirmed — the party is at a restaurant.');
  });
  test('the list line is the meal at the place, unpriced until she adds a price', () => {
    const line = pb.playbookFoodPlan(at).list.find((l) => l.id === 'fa-catering');
    expect(line.item).toBe('The meal at Juniper Table');
    expect(line.note).toBe('Ask Juniper Table for a price per person and any minimum. Tax, tip and drinks may be extra.');
    expect([line.low, line.high]).toEqual([0, 0]);
    const spend = hostSpending(at);
    expect(spend.mealToPrice).toEqual({ title: 'The meal at Juniper Table', sub: 'Add the price per person when you have it.' });
  });
  test('her price is shown as hers, and the ask stands down', () => {
    const paid = { ...at, foodLocked: { 'fa-catering': 600 } };
    expect(pb.playbookFoodPlan(paid).list.find((l) => l.id === 'fa-catering').locked).toBe(600);
    expect(hostSpending(paid).mealToPrice).toBe(null);
  });
  test('the assistant is told to say it the same way', () => {
    // It reads the raw figures, where what is left is still the whole budget (review, 1/2/2027).
    const { description } = TOOLS.find((x) => x.name === 'get_money');
    expect(description).toContain('When `mealToPrice` is not null');
    expect(description).toContain('"left before the meal"');
  });
  test('at home the catering line is as it was', () => {
    const line = pb.playbookFoodPlan(ev('Birthday', { venue: 'Home', venueKind: 'home' })).list.find((l) => l.id === 'fa-catering');
    expect(line.item).toBe('Catering — the caterer provides the food');
    expect(line.high).toBeGreaterThan(0);
    expect(hostSpending(ev('Birthday', { venueKind: 'home' })).mealToPrice).toBe(null);
  });
});

describe('Room left while the meal has no price (approved 1/2/2027)', () => {
  const base = { ...ev('Birthday', AT), totalBudget: 2000 };
  const paid = { ...base, foodLocked: { 'fa-catering': 600 } };
  const figuresOf = (e) => { const s = hostSpending(e); return { s, mf: moneyFigures({ ...s, planned: e.totalBudget }) }; };
  test('every money reader says "left before the meal", from the one flag', () => {
    const { s, mf } = figuresOf(base);
    const money = { ...s, planned: 2000 };
    const fig = moneyText(mf, 'headroom');
    expect(mf.headroom).toBeGreaterThan(0);
    expect(leftWords(mf)).toBe('left before the meal');
    expect(moneyBar(mf).cap).toBe(`${fig} left before the meal`);
    expect(budgetHeroCopy(base).title).toBe(`${fig} left before the meal.`);
    expect(planHeadroomLine(money, false)).toBe(`${fig} left before the meal.`);
    const step = MONEY_PART.steps.find((x) => x.k === 'cost');
    expect(step.sub(moneyPathState(base, s))).toBe(`${fig} left before the meal`);
    expect(answerPlanQuestion('what is left?', { event: base, money }).answer).toBe(`${fig} left before the meal.`);
  });
  test('once her price is in, the words are as they were', () => {
    const { mf } = figuresOf(paid);
    expect(leftWords(mf)).toBe('left');
    expect(moneyBar(mf).cap).toBe(`${moneyText(mf, 'headroom')} left`);
    expect(budgetHeroCopy(paid).title).not.toMatch(/before the meal/);
  });
  test('over budget still says over', () => {
    const over = { ...base, totalBudget: 1 };
    const { mf } = figuresOf(over);
    expect(mf.headroom).toBeLessThan(0);
    expect(mf.beforeMeal).toBeFalsy();
    expect(budgetHeroCopy(over).title).not.toMatch(/before the meal/);
  });
});

describe('Q12: two steps once the place is saved', () => {
  const tasks = (e) => pb.playbookChecklist(e).map((r) => r.task);
  const ASK = 'Ask The Ironwood Hall what time the party has to end — Get the time in writing, with what is included and the cancellation terms.';
  const HALL = { venue: 'The Ironwood Hall', venueKind: 'venue', venueConfirmed: true };
  test.each(['Sweet 16', 'Quinceañera', 'Fundraiser / Gala'])('%s asks when it has to end', (type) => {
    const saved = tasks(ev(type, HALL));
    expect(saved).toContain(ASK);
    expect(saved.filter((t) => /^tour/i.test(t))).toEqual([]);
    expect(tasks(ev(type)).some((t) => /^tour/i.test(t))).toBe(true);
  });
  test('a Repast at a restaurant no longer reserves a hall; elsewhere it does', () => {
    const hall = /^Reserve the fellowship hall/;
    expect(tasks(ev('Repast', AT)).filter((t) => hall.test(t))).toEqual([]);
    expect(tasks(ev('Repast', AT)).some((t) => /^Reserve the table/.test(t))).toBe(true);
    expect(tasks(ev('Repast', HALL)).some((t) => hall.test(t))).toBe(true);
  });
});

describe('Q13: nothing to do is not "All set"', () => {
  const menuStep = FOOD_PART.steps.find((s) => s.k === 'menu');
  const menuValue = (e) => menuStep.value(foodPathState(e, pb.playbookFoodPlan(e)));
  test.each(['Conference', 'Team Retreat', 'Group Trip', 'Couples Trip', 'Repast'])('%s asked no menu question', (type) => {
    expect(menuValue(ev(type))).toBe('Nothing to decide here');
  });
  // These two ask one food call, the drinks: still to decide, then said as done.
  test.each(['Elopement', 'Surprise Proposal'])('%s: its drinks call is a choice, so it is counted and then all set', (type) => {
    expect(menuValue(ev(type))).toBe('1 to decide');
    const call = pb.getPlaybook(type).decisions.find((d) => d.drinksCall === true);
    expect(menuValue(ev(type, { foodChoices: { [call.id]: optionsOf(call)[0] } }))).toBe('All set');
  });
  test('a plan that answered its menu questions still says All set', () => {
    expect(menuStep.value({ menuOpen: [], menuAsked: true })).toBe('All set');
  });
  test('the space with nothing to check', () => {
    const space = VENUE_PART.steps.find((s) => s.k === 'space');
    const s = (st) => ({ qs: [], vf: { display: 'x', findable: true }, place: { missing: 0, noted: st }, trip: false });
    expect(space.value(s(false))).toBe('Nothing to check here');
    expect(placeRowValue(s(false))).toBe('Nothing to check here');
    expect(space.value(s(true))).toBe('All set');
    const trip = ev('Couples Trip', { venue: 'Harbor Hotel', venueAddress: '1 Main St', venueCity: 'Baltimore', venueState: 'MD' });
    expect(venuePathState(trip).place.noted).toBe(false);
    expect(venuePathState(ev('Birthday', { venue: 'The Hall', venueKind: 'venue', parkingNotes: 'Lot behind' })).place.noted).toBe(true);
  });
});

describe('Q14: the cake', () => {
  const cake = pb.getPlaybook('Birthday').decisions.find((d) => d.id === 'cake');
  const ours = (days) => boardDecisionND(ev('Birthday', { date: iso(days) }), cake).proposed;
  test('five or more days out', () => {
    const line = 'It’s the moment everyone sings around. Order early; bakeries differ.';
    expect(ours(12)).toEqual({ value: 'Order a cake', why: line });
    expect(ours(5)).toEqual({ value: 'Order a cake', why: line });
  });
  test('under five days, our pick is cupcakes', () => {
    expect(ours(4)).toEqual({ value: 'Cupcakes', why: 'A custom cake may not be ready in time. Some grocery bakeries need only a day, so call today.' });
  });
});

// Q16's words are read on the screen: hostv2/e2e/theSignInTrapsAreClosed.spec.mjs.

test('a birthday with no date is not told its cake is too late', () => {
  // No date is not "today" (review, 1/2/2027): the pick stays the usual one and the short-notice words stay off.
  const row = pb.playbookDecisionBoard(ev('Birthday', { date: '' })).open.concat(pb.playbookDecisionBoard(ev('Birthday', { date: '' })).deferred).find((r) => r.id === 'cake');
  expect(row).toBeTruthy();
  expect(JSON.stringify(row)).not.toMatch(/may not be ready in time/);
  expect(pb.decisionFactsFor(ev('Birthday', { date: '' })).daysOut.known).toBe(false);
});

test('Q17: the iPhone app says the trip tools are not in it, and names no price', () => {
  const trip = { passRequired: true, passReasons: ['destination'] };
  process.env.REACT_APP_API_BASE_URL = 'https://api.example.test';
  process.env.REACT_APP_BILLING_LIVE = '1';
  window.Capacitor = { isNativePlatform: () => true };
  try {
    expect(creationDisclosure(trip)).toBe('The trip tools, like finding places to stay, are not included in this app.');
  } finally { delete window.Capacitor; }
  expect(creationDisclosure(trip)).toMatch(/One-Event Pass/);
  delete process.env.REACT_APP_API_BASE_URL;
  delete process.env.REACT_APP_BILLING_LIVE;
});
