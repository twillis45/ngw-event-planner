import { answerPlanQuestion } from '../askPlan';

const CTX = {
  money: { planned: 5000, committed: 3250, expectedEstimated: 682, spent: 2568, unpricedItems: 2, unpricedPlanned: 900 },
  foodPlan: { foodLow: 800, foodHigh: 1100, perHeadLow: 32, perHeadHigh: 44, guests: 25 },
  guests: 25,
  guestBand: 'planned around · likely 21–26 on the day',
  wx: { pop: 65, rainWindow: { label: 'late afternoon' } },
  readiness: { done: 4, total: 6, nextLabel: 'Add the location' },
  eventName: 'My Crab Feast',
};

describe('answerPlanQuestion — deterministic, honest, sourced', () => {
  test('budget fit: an amount that covers reports the headroom', () => {
    const r = answerPlanQuestion('will $4000 cover it?', CTX);
    expect(r.matched).toBe(true);
    expect(r.route).toBe('budget');
    expect(r.answer).toMatch(/covers/i);
    expect(r.answer).toMatch(/\$750/); // 4000 - 3250
    expect(r.basis.join(' ')).toMatch(/\$3,250/); // names the committed source
    expect(r.basis.slice(1)).toEqual(['About $682 of that is still estimated.', '2 prices to add.']); // flags the soft portion
  });

  test('budget fit: a short amount reports the shortfall against committed', () => {
    const r = answerPlanQuestion('is $2k enough?', CTX);
    expect(r.matched).toBe(true);
    expect(r.answer).toMatch(/short/i);
    expect(r.answer).toMatch(/\$1,250/); // 3250 - 2000
  });

  // This case previously MATCHED and answered with the whole-plan shortfall —
  // the host asked about crabs for 50 and got a number about the entire plan at
  // its current 25. Answering the question we can compute instead of the one
  // asked is the failure; declining hands it to a tool-calling answer.
  test('budget fit declines a question scoped to one part of the plan', () => {
    const r = answerPlanQuestion('will $2,000 cover crabs for 50?', CTX);
    expect(r.matched).toBe(false);
    expect(r.answer).not.toMatch(/\$1,250|\$750|covers/i);
  });

  test('budget fit declines a head count the plan is not sized for', () => {
    expect(answerPlanQuestion('is $2,000 enough for 50 guests?', CTX).matched).toBe(false);
    // ...but the plan's OWN size is still answerable.
    expect(answerPlanQuestion('is $4,000 enough for 25 guests?', CTX).matched).toBe(true);
  });

  test('a head count is never read as a dollar figure', () => {
    // Previously "50" became money: "$50 is about $3,200 short".
    const r = answerPlanQuestion('do I have enough crabs for 50 people?', CTX);
    expect(r.answer).not.toMatch(/\$50\b/);
    expect(r.matched).toBe(false);
  });

  test('spend so far reads money.spent and counts what has no price', () => {
    const r = answerPlanQuestion('how much have I spent?', CTX);
    expect(r.answer).toMatch(/\$2,568/);
    expect(r.answer).toContain('2 prices to add (about $900).');
    expect(r.basis).toEqual(['Only prices you enter count as spent. Add what you paid and this updates.']);
  });

  test('food cost gives the range; per-person gives the per-head band', () => {
    expect(answerPlanQuestion('what does the food cost?', CTX).answer).toMatch(/\$800.*\$1,100/);
    expect(answerPlanQuestion('food cost per person?', CTX).answer).toMatch(/\$32.*\$44/);
  });

  test('guests reads the resolved count', () => {
    expect(answerPlanQuestion('how many are coming?', CTX).answer).toMatch(/25/);
  });

  test('weather reads the forecast pop honestly', () => {
    const r = answerPlanQuestion('will it rain?', CTX);
    expect(r.answer).toMatch(/65%/);
    expect(r.answer).toMatch(/backup/i);
  });

  test('readiness reads N of M and the next cue', () => {
    const r = answerPlanQuestion('am I ready?', CTX);
    expect(r.answer).toMatch(/4 of 6/);
    expect(r.answer).toMatch(/Add the location/);
  });

  test('unrecognized questions answer honestly — never fabricate', () => {
    const r = answerPlanQuestion('what color tablecloth is trendy this year?', CTX);
    expect(r.matched).toBe(false);
    expect(r.answer).toMatch(/money, food, guests, weather/i);
  });

  test('a term is silent when its data is absent (no invention)', () => {
    const r = answerPlanQuestion('will it rain?', { eventName: 'X' }); // no wx
    expect(r.matched).toBe(false); // falls through to honest fallback, not a made-up forecast
  });
});

// Run 2 (11/6/2026): R2-17 crab copy on a game night; R2-18 Ask compared
// against `committed` ($255) while Home and Money showed the expected total ($285).
describe('one figure for what the plan costs, in words true to any event', () => {
  const GAME = { money: { planned: 0, expected: 285, expectedEstimated: 285, committed: 255, spent: 0, unpricedItems: 3, unpricedPlanned: 255 }, guests: 10, eventName: 'Vida’s Game Night' };
  test('"will $270 cover it?" answers against the expected total Home shows', () => {
    const r = answerPlanQuestion('will $270 cover it?', GAME);
    expect(r.answer).toMatch(/short/);
    expect(r.answer).toMatch(/\$285/);
  });
  test('no crab in the money basis', () => {
    expect(answerPlanQuestion('will $2,000 cover it?', GAME).basis.join(' ')).not.toMatch(/crab/i);
    expect(answerPlanQuestion('how much have I spent?', GAME).basis.join(' ')).not.toMatch(/crab/i);
  });
});

// Owner phone screenshot (12/10/2026): "How much am I over budget" missed the
// matcher and fell to the broader look. Over/under with no amount is a money
// question the plan can answer directly.
describe('over / under budget with no amount', () => {
  const OVER = { money: { planned: 3000, committed: 3392, expectedEstimated: 400, spent: 0, unpricedItems: 1, unpricedPlanned: 400 }, eventName: 'Pool Party' };
  test('"how much am I over budget" answers the overage, routed to budget', () => {
    const r = answerPlanQuestion('How much am I over budget', OVER);
    expect(r.matched).toBe(true);
    expect(r.route).toBe('budget');
    expect(r.answer).toMatch(/\$392 over your \$3,000 budget/);
    expect(r.basis.join(' ')).toMatch(/\$3,000/);
    expect(r.basis.join(' ')).toMatch(/\$3,392/);
    expect(r.basis.slice(1)).toEqual(['About $400 of that is still estimated.', '1 price to add.']);
  });
  test('"am I over budget?" and "how far over" match too', () => {
    expect(answerPlanQuestion('am I over budget?', OVER).matched).toBe(true);
    expect(answerPlanQuestion('how far over?', OVER).matched).toBe(true);
  });
  test('under budget says so plainly', () => {
    const r = answerPlanQuestion('under budget?', CTX);
    expect(r.matched).toBe(true);
    expect(r.answer).toMatch(/not over/i);
    expect(r.answer).toMatch(/\$1,750 under/);
  });
  test('uses the expected total when the plan has one, like the fit answer', () => {
    const r = answerPlanQuestion('am I over budget?', { money: { planned: 270, expected: 285, committed: 255 } });
    expect(r.answer).toMatch(/\$15 over/);
  });
  test('no budget or no committed total stays unmatched', () => {
    expect(answerPlanQuestion('am I over budget?', { money: { planned: 0, committed: 300 } }).matched).toBe(false);
    expect(answerPlanQuestion('am I over budget?', { money: { planned: 3000, committed: 0 } }).matched).toBe(false);
    expect(answerPlanQuestion('am I over budget?', {}).matched).toBe(false);
  });
  test('a question about one part of the plan is declined', () => {
    expect(answerPlanQuestion('is the food over budget?', OVER).matched).toBe(false);
  });
});

describe('a weather question with no forecast is answered from the plan (owner 12/11)', () => {
  test('says why there is no forecast instead of handing off', () => {
    const r = answerPlanQuestion('Will it rain?', { wx: null, wxMissing: 'Forecasts reach about 14 days out; your day is 30 days away. Ask again closer in.' });
    expect(r && r.matched).toBe(true);
    expect(r.route).toBe('rain');
    expect(r.basis[0]).toMatch(/14 days/);
  });
  test('a loaded forecast still wins', () => {
    const r = answerPlanQuestion('will it rain', { wx: { pop: 10 }, wxMissing: 'x' });
    expect(r.answer).toMatch(/unlikely/);
  });
});

describe('the day forecast shape is read too (owner 12/11: "we should be able to see the weather")', () => {
  test('precipitation, temps and sky answer "Will it rain?"', () => {
    const r = answerPlanQuestion('Will it rain?', { wx: { precipitation: 15, temp: { min: 31.6, max: 44.2 }, conditions: 'Clear sky' } });
    expect(r.matched).toBe(true);
    expect(r.route).toBe('rain');
    expect(r.answer).toBe('Rain looks unlikely — about 15%. 32°–44°F, clear sky.');
  });
  test('a forecast with no rain figure still answers from the plan', () => {
    const r = answerPlanQuestion("what's the weather?", { wx: { conditions: 'Snow' } });
    expect(r.matched).toBe(true);
    expect(r.answer).toMatch(/No forecast/);
  });
  test('a hot dog question is not a weather question', () => {
    const r = answerPlanQuestion('how many hot dogs?', { wx: { precipitation: 15 } });
    expect(r && r.route).not.toBe('rain');
  });
});

