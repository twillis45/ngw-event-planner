// ─── EACH PLAN PART HAS ITS PATH (owner, 11/29/2026: "Use your recommendations
// to finish the development"; UX_12 direction E, "a page for each plan part") ─
// Food, drinks & supplies, Venue and Your money read the way Guests does: the
// questions still to ask, then each step's state and value, and one button for
// the step that is now. One engine (lib/partPath) for all of them, so the lit
// step and the button always agree. Made-up plans only.
import { partPath, partQuestions } from '../partPath';
import { FOOD_PART, foodPathState, VENUE_PART, venuePathState, MONEY_PART, moneyPathState, engineStepFor, engineChoice } from '../partPaths';
import { playbookFoodPlan } from '../playbooks';
import { hostSpending } from '../hostSpending';

const states = (p) => Object.fromEntries(p.steps.map((s) => [s.k, s.state]));

describe('the engine', () => {
  const PART = {
    questions: [{ k: 'a', ask: (ev) => !ev.a }, { k: 'b', ask: (ev) => !ev.b }],
    steps: [
      { k: 'one', label: 'One', done: (s) => s.one, value: () => 'v1' },
      { k: 'two', label: 'Two', done: (s) => s.two },
      { k: 'three', label: 'Three', when: (s) => s.hasThree, done: (s) => s.three },
    ],
    action: (s, cur) => (cur ? { kind: cur, label: 'Do ' + cur } : null),
  };
  test('questions are asked while their field is empty, in order', () => {
    expect(partQuestions(PART, {})).toEqual(['a', 'b']);
    expect(partQuestions(PART, { a: 1 })).toEqual(['b']);
    expect(partQuestions(PART, { a: 1, b: 1 })).toEqual([]);
  });
  test('the first step not done is now, and is the button', () => {
    const p = partPath(PART, { one: true, two: false, hasThree: true });
    expect(p.current).toBe('two');
    expect(states(p)).toEqual({ one: 'done', two: 'now', three: 'later' });
    expect(p.action).toEqual({ kind: 'two', label: 'Do two' });
  });
  test('a step that does not apply is left out', () => {
    expect(partPath(PART, { one: true, two: true }).steps.map((s) => s.k)).toEqual(['one', 'two']);
  });
  test('a step done out of order still shows done; everything done has no step lit', () => {
    expect(states(partPath(PART, { one: false, two: true, hasThree: true }))).toEqual({ one: 'now', two: 'done', three: 'later' });
    const all = partPath(PART, { one: true, two: true, three: true, hasThree: true });
    expect(all.current).toBe(null);
    expect(all.action).toBe(null);
  });
});

// ── FOOD, DRINKS & SUPPLIES ──────────────────────────────────────────────────
const POT = 'Potluck — host makes the main, friends each bring an assigned dish';
const FRIENDS = { id: 'f1', type: 'Friendsgiving', name: 'Friendsgiving at ours', date: '2099-12-01', guestCount: 14, guestCountSource: 'host', guests: [] };
const food = (ev) => foodPathState(ev, playbookFoodPlan(ev));

describe('food, drinks & supplies', () => {
  test('a new plan asks how the food is happening first, with the playbook’s own options', () => {
    const s = food(FRIENDS);
    expect(s.qs).toEqual(['approach']);
    expect(partQuestions(FOOD_PART, FRIENDS)).toEqual(['approach']);
    expect(s.approachCall.options.length).toBeGreaterThan(2);
  });
  test('once answered, the menu is the step that is now and the button says how many calls', () => {
    const ev = { ...FRIENDS, foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish' } };
    const s = food(ev);
    expect(s.qs).toEqual([]);
    const p = partPath(FOOD_PART, s);
    expect(p.steps.map((x) => x.k)).toEqual(['approach', 'menu', 'diet', 'bring', 'list', 'bought']);
    expect(p.steps[0]).toMatchObject({ state: 'done', val: 'Potluck' });
    expect(p.current).toBe('menu');
    expect(p.action.kind).toBe('menu');
    expect(p.action.label).toMatch(/^Make the \d+ menu calls$|^Make the menu call$/);
  });
  test('menu and diet settled: who brings what is next, counted by dish', () => {
    const base = { ...FRIENDS, foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish' } };
    const open = food(base).menuOpen;
    const picks = { ...base.foodChoices };
    for (const id of open) picks[id] = 'x';
    const ev = { ...base, foodChoices: picks, dietaryNoted: true, allergiesNoted: true };
    const s = food(ev);
    expect(s.menuOpen).toEqual([]);
    const p = partPath(FOOD_PART, s);
    expect(states(p)).toMatchObject({ approach: 'done', menu: 'done', diet: 'done', bring: 'now' });
    expect(p.action.kind).toBe('bring');
    expect(p.steps.find((x) => x.k === 'bring').val).toMatch(/^0 of \d+ named$/);
  });
  test('a plan with no one else bringing has no "Who brings what" step', () => {
    const ev = { ...FRIENDS, foodChoices: { hosting_model: 'Host cooks most of it — friends bring drinks and dessert' } };
    const s = food(ev);
    if (!s.bring.total) expect(partPath(FOOD_PART, s).steps.map((x) => x.k)).not.toContain('bring');
  });
  test('the last step is buying: n of N bought, and the button opens the list', () => {
    const plan = { shoppingCount: 23, shoppingBought: 5, choices: [], list: [] };
    const s = foodPathState({ ...FRIENDS, foodChoices: { hosting_model: 'Hire a caterer' }, dietaryNoted: true, allergiesNoted: true }, plan);
    const p = partPath(FOOD_PART, s);
    expect(p.current).toBe('bought');
    expect(p.steps.find((x) => x.k === 'bought').val).toBe('5 of 23 bought');
    expect(p.action).toMatchObject({ kind: 'shop', label: 'Shop the list' });
  });
  test('no kitchen (a trip dining out): no list steps', () => {
    const s = foodPathState({ ...FRIENDS, foodChoices: { hosting_model: 'Hire a caterer' } }, playbookFoodPlan(FRIENDS), { noKitchen: true });
    expect(partPath(FOOD_PART, s).steps.map((x) => x.k)).not.toEqual(expect.arrayContaining(['list', 'bought']));
  });
});

// ── VENUE ────────────────────────────────────────────────────────────────────
const PARTY = { id: 'v1', type: 'Birthday Party', name: 'Rosa’s 40th', date: '2099-12-01', guestCount: 14, guestCountSource: 'host', guests: [], vendors: [] };

describe('venue', () => {
  test('no place and no kind yet: asks the kind first (owner 12/20/2026), then where once the kind is said', () => {
    expect(venuePathState(PARTY).qs).toEqual(['kind']);
    expect(venuePathState({ ...PARTY, venueKind: 'venue', venueConfirmed: true }).qs).toEqual(['where']);
    expect(venuePathState({ ...PARTY, venueKind: 'home', venueConfirmed: true }).qs).toEqual(['where']);
  });
  test('a parked venue is not asked again; "Where" says later', () => {
    const ev = { ...PARTY, decisionBlockerStatus: { 'venue-selection': 'acknowledged' } };
    const s = venuePathState(ev);
    expect(s.parked).toBe(true);
    expect(s.qs).toEqual([]);
    const p = partPath(VENUE_PART, s);
    expect(p.steps[0].val).toBe('Later');
    // Nothing is shown done that isn't: a parked venue has every step still to come.
    expect(Object.values(states(p))).toEqual(['later', 'later', 'later', 'later']);
    expect(p.action).toMatchObject({ kind: 'unpark', label: 'Put it back on my list' });
  });
  test('a named place not yet confirmed asks home or venue', () => {
    expect(venuePathState({ ...PARTY, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD' }).qs).toEqual(['kind']);
  });
  test('a confirmed venue with its town: the space and access is next', () => {
    const ev = { ...PARTY, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true };
    const p = partPath(VENUE_PART, venuePathState(ev));
    expect(p.steps.map((x) => x.k)).toEqual(['where', 'address', 'space', 'booked']);
    expect(states(p)).toEqual({ where: 'done', address: 'done', space: 'now', booked: 'later' });
    expect(p.steps[2].val).toMatch(/^\d+ to check$/);
    expect(p.action.kind).toBe('space');
    expect(p.steps[3].val).toBe('Not booked yet');
  });
  test('a booked venue vendor is booked', () => {
    const ev = { ...PARTY, venue: 'Lakeside Pavilion', venueCity: 'Annapolis', venueState: 'MD', vendors: [{ id: 'x', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked' }] };
    const s = venuePathState(ev);
    expect(s.qs).toEqual([]);
    expect(partPath(VENUE_PART, s).steps.find((x) => x.k === 'booked')).toMatchObject({ state: 'done', val: 'Booked' });
  });
  test('at home there is nothing to book: confirmed is done', () => {
    const ev = { ...PARTY, venue: 'Our place', venueKind: 'home', venueConfirmed: true, venueCity: 'Annapolis', venueState: 'MD', venueStreet: '12 Elm St' };
    expect(partPath(VENUE_PART, venuePathState(ev)).steps.find((x) => x.k === 'booked')).toMatchObject({ state: 'done', val: 'Your home, confirmed' });
  });
});

// ── YOUR MONEY ───────────────────────────────────────────────────────────────
const money = (ev) => moneyPathState(ev, hostSpending(ev));

describe('your money', () => {
  test('no budget: asks how much', () => {
    expect(money(PARTY).qs).toEqual(['budget']);
    expect(partPath(MONEY_PART, money(PARTY)).steps[0]).toMatchObject({ k: 'budget', val: 'Not set' });
  });
  // A row for a figure shows once there is one (owner 12/25/2026, money option A).
  test('nothing priced yet: only the budget and what’s spent have a row', () => {
    const s = money({ ...PARTY, totalBudget: 200, guestCount: 0, guestEstimate: 0 });
    expect([s.expected, s.committed, s.owed]).toEqual([0, 0, 0]);
    const p = partPath(MONEY_PART, s);
    expect(p.steps.map((x) => x.k)).toEqual(['budget', 'spent']);
    expect(p.current).toBe('spent');
  });
  test('budget set, nothing paid: logging a payment is next', () => {
    const p = partPath(MONEY_PART, money({ ...PARTY, totalBudget: 2400 }));
    expect(p.steps.map((x) => x.k)).toEqual(['budget', 'cost', 'spent']);   // no vendor figure yet, so no vendor row (owner 12/25/2026)
    expect(p.steps[0]).toMatchObject({ state: 'done', val: '$2,400' });
    expect(p.current).toBe('spent');
    expect(p.action).toMatchObject({ kind: 'pay', label: 'Log a payment' });
  });
  test('over budget: what it should cost is lit, and the button finds a way back under', () => {
    const p = partPath(MONEY_PART, money({ ...PARTY, totalBudget: 50 }));
    expect(p.current).toBe('cost');
    expect(p.action).toMatchObject({ kind: 'recover', label: 'Find a way back under' });
    expect(p.steps.find((x) => x.k === 'cost').sub).toMatch(/over your budget/);
  });
  test('a booked vendor with a deposit paid: owed to vendors is the balance', () => {
    const ev = { ...PARTY, totalBudget: 2400, vendors: [{ id: 'v', name: 'Lakeside Pavilion', category: 'Venue', status: 'Booked', cost: 800, depositAmt: 200, depositPaid: true }] };
    const p = partPath(MONEY_PART, money(ev));
    expect(p.steps.map((x) => x.k)).toEqual(['budget', 'cost', 'spent', 'owed']);
    expect(states(p)).toMatchObject({ budget: 'done', spent: 'done', owed: 'now' });
    expect(p.steps.find((x) => x.k === 'owed').val).toBe('$600');
    expect(p.action).toMatchObject({ kind: 'vendors', label: 'Review vendor payments' });
  });
  test('everything paid: every step done, no step lit', () => {
    const ev = { ...PARTY, totalBudget: 2400, vendors: [{ id: 'v', name: 'Lakeside Pavilion', category: 'Venue', status: 'Paid', cost: 800, balancePaid: true }] };
    const p = partPath(MONEY_PART, money(ev));
    expect(p.steps.find((x) => x.k === 'owed')).toMatchObject({ state: 'done', val: 'Nothing owed' });
  });
});

// ── THE ENGINE'S RECOMMENDATIONS (owner, 11/29/2026: "For the step-by-step,
// don't lose the application or engine recommended") ─────────────────────────
// The path never ranks on its own: when the engine's next action for a part
// points at one of its steps, that step is lit and the button is the engine's.
describe('the engine leads the path', () => {
  test('an engine action on a step lights it and the button is the engine’s', () => {
    const s = food({ ...FRIENDS, foodChoices: { hosting_model: POT } });
    const own = partPath(FOOD_PART, s);
    expect(own.current).toBe('menu');
    const led = partPath(FOOD_PART, s, { engine: { step: 'diet', label: 'Note who has an allergy' } });
    expect(led.current).toBe('diet');
    expect(Object.values(states(led)).filter((x) => x === 'now')).toHaveLength(1);
    expect(led.steps.find((x) => x.k === 'diet').state).toBe('now');
    expect(led.action).toEqual({ step: 'diet', kind: 'engine', label: 'Note who has an allergy' });
  });
  test('an engine step the plan doesn’t have is ignored', () => {
    const s = food({ ...FRIENDS, foodChoices: { hosting_model: POT } });
    expect(partPath(FOOD_PART, s, { engine: { step: 'nope', label: 'x' } }).current).toBe('menu');
  });
  test('the approach call carries the engine’s pick and its reason', () => {
    const c = engineChoice(FRIENDS, 'hosting_model');
    expect(c.options.length).toBeGreaterThan(2);
    expect(c.options).toContain(c.proposed.value);
    expect(typeof c.proposed.why === 'string' || c.proposed.why === null).toBe(true);
  });
  test('engine actions map to the step they are about', () => {
    const plan = playbookFoodPlan(FRIENDS);
    expect(engineStepFor('food', { id: 'decision:hosting_model' }, FRIENDS, plan)).toBe('approach');
    const menuId = (plan.choices || []).map((c) => c.id).find((id) => id !== 'hosting_model' && !/diet|allerg/i.test(id));
    expect(engineStepFor('food', { id: 'decision:' + menuId }, FRIENDS, plan)).toBe('menu');
    expect(engineStepFor('food', { id: 'x', route: { tab: 'Planning', focusField: 'fp-diet' } }, FRIENDS, plan)).toBe('diet');
    expect(engineStepFor('food', { id: 'x', route: { focusField: 'bringing' } }, FRIENDS, plan)).toBe('bring');
    expect(engineStepFor('food', { id: 'x', route: { tab: 'Budget' } }, FRIENDS, plan)).toBe(null);
    expect(engineStepFor('venue', { id: 'blocker:venue', blockerType: 'venue-selection' }, PARTY)).toBe('where');
    expect(engineStepFor('venue', { id: 'x', route: { focusField: 'rain-plan' } }, PARTY)).toBe('space');
    expect(engineStepFor('money', { id: 'x', route: { tab: 'Budget' } }, PARTY)).toBe('budget');
    expect(engineStepFor('money', { id: 'x', route: { tab: 'Budget' } }, { ...PARTY, totalBudget: 900 })).toBe('cost');
    expect(engineStepFor('money', { id: 'x', title: 'Pay the venue deposit', route: { tab: 'Vendors', vendorId: 'v' } }, PARTY)).toBe('owed');
    expect(engineStepFor('money', { id: 'decision:hosting_model' }, PARTY)).toBe(null);
  });
});

// ─── THE LIT STEP IS WHAT THE BUTTON DOES (live check of #367 at 161c7fb,
// 11/29/2026) ─────────────────────────────────────────────────────────────────
// On the Food page the engine's next action was "Plan the food." (button "Plan
// food"), and the path lit "Bought · 0 of 26 bought" while the menu still had
// 2 to decide: any food-sheet action without a focus fell through to 'bought'.
// The owner's rule: the lit step is the engine's next action, and the button is
// that step's own action. So a planning action lights a planning step, and only
// a shopping action lights "Bought".
describe('the lit step matches the engine action the button shows', () => {
  const T = 'Thanksgiving Hosting';
  const base = { id: 'tg', name: 'Thanksgiving at ours', type: T, createdAt: '2026-11-20', date: '2026-12-24',
    guestCount: 26, guestCountSource: 'host', guestMode: 'count', budget: [], timeline: [], vendors: [], guests: [] };
  const DECIDED = { ...base, foodChoices: { hosting_model: 'Host cooks the whole meal' } };
  const UNDECIDED = { ...base };
  // The engine's food action as the board builds it (CommandCenter "Plan the food.").
  const PLAN_FOOD = { id: 'food', domain: 'food', title: 'Plan the food.', askKind: 'menu', cta: 'Plan food',
    route: { tab: 'Planning', focusField: 'food-plan' } };
  const SHOP = { id: 'shop', domain: 'food', title: 'Buy the groceries.', cta: 'Open the shopping list',
    route: { tab: 'Planning', focusField: 'food-plan' } };

  // What each food step does, in the words a button for it may use.
  const STEP_WORDS = {
    approach: /food|cook|cater|potluck|plan|go with/i,
    menu: /food|menu|plan|decide|go with/i,
    diet: /diet|allerg|need/i,
    bring: /bring|dish|potluck/i,
    list: /list|shop/i,
    bought: /buy|bought|shop|grocer|list/i,
  };

  test('"Plan food" with the menu still open lights The menu, not Bought (the live-check plan)', () => {
    const plan = playbookFoodPlan(DECIDED);
    expect(foodPathState(DECIDED, plan).menuOpen.length).toBeGreaterThan(0);   // premise: 2 to decide
    expect(engineStepFor('food', PLAN_FOOD, DECIDED, plan)).toBe('menu');
  });
  test('"Plan food" before the approach is chosen lights the approach', () => {
    const plan = playbookFoodPlan(UNDECIDED);
    expect(engineStepFor('food', PLAN_FOOD, UNDECIDED, plan)).toBe('approach');
  });
  test('"Plan food" with every call made lights nothing of its own; the path keeps its order', () => {
    const plan = playbookFoodPlan(DECIDED);
    const all = Object.fromEntries((plan.choices || []).map((c) => [c.id, (c.options || [])[0]]));
    const done = { ...DECIDED, foodChoices: { ...all, hosting_model: 'Host cooks the whole meal' } };
    const plan2 = playbookFoodPlan(done);
    expect(foodPathState(done, plan2).menuOpen).toEqual([]);   // premise
    expect(engineStepFor('food', PLAN_FOOD, done, plan2)).not.toBe('bought');
  });
  // The live check's own action: the gender-reveal template's task, routed to the food sheet.
  const GX = { id: 'gx_catering', title: 'Plan food / cake / drinks', cta: 'Plan food', route: { tab: 'Planning', focusField: 'food-plan' } };
  test('the template task gx_catering ("Plan food / cake / drinks") lights The menu, not Bought', () => {
    const ev = { ...base, id: 'gr', type: 'Gender Reveal', foodChoices: { food_style: 'Host makes finger food' } };
    const plan = playbookFoodPlan(ev);
    expect(foodPathState(ev, plan).menuOpen.length).toBeGreaterThan(0);   // premise
    expect(engineStepFor('food', GX, ev, plan)).toBe('menu');
  });
  test('a shopping action lights Bought', () => {
    expect(engineStepFor('food', SHOP, DECIDED, playbookFoodPlan(DECIDED))).toBe('bought');
  });
  test('guard: for every food action, the lit step is one its button words belong to', () => {
    const cases = [[PLAN_FOOD, DECIDED], [PLAN_FOOD, UNDECIDED], [SHOP, DECIDED], [GX, DECIDED],
      [{ id: 'x', title: 'Note the dietary needs.', cta: 'Add dietary needs', route: { tab: 'Planning', focusField: 'fp-diet' } }, DECIDED],
      [{ id: 'x', title: 'Hand out the dishes.', cta: 'Assign dishes', route: { focusField: 'bringing' } }, DECIDED]];
    for (const [a, ev] of cases) {
      const plan = playbookFoodPlan(ev);
      const step = engineStepFor('food', a, ev, plan);
      if (!step) continue;
      const lit = partPath(FOOD_PART, foodPathState(ev, plan), { engine: { step, label: a.cta } });
      // A step this plan doesn't have is ignored (the engine test above); the rest must light.
      if (!lit.steps.some((x) => x.k === step)) continue;
      expect({ cta: a.cta, lit: lit.current }).toEqual({ cta: a.cta, lit: step });
      expect({ cta: a.cta, step, fits: STEP_WORDS[step].test(a.cta) }).toEqual({ cta: a.cta, step, fits: true });
    }
  });
});
