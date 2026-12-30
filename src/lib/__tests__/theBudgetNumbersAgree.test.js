// ─── THE BUDGET NUMBERS AGREE (budget audit, 12/5/2026; owner-approved A–L) ──
//
// Live audit, the mid plan ($600 budget, photographer booked at $250 with $100
// paid, a $41.50 turkey receipt): the sheet read "$509.50 expected · $250
// spoken for · $141.50 actually spent" above a bar keyed "$142 spent · $150
// booked, not yet paid · $308 of $600 not yet spent or booked" under a
// headline of "$90.50" room left. Five figures, three meanings of "left", two
// values of "spent", and nothing on the card added up to anything else.
//
// The one model: moneyFigures rounds each base figure ONCE — money paid or
// agreed to the cent (the 11/05 ruling), a total with an estimate in it to
// whole dollars (owner ruling, 12/5/2026) — and every part is derived from
// the rounded figures, so
//   spent + booked + still estimated = expected
//   budget − expected = left (or over)
// on every surface that prints them. These are the lib half of the guard;
// hostv2/e2e/theBudgetNumbersAgree.spec.mjs reads the printed figures.
import { moneyFigures, moneyBar, moneyPartsLine, MONEY_LABELS, headroomLabel } from '../moneyFigures';
import { budgetChoices, suggestedBudget } from '../budgetChoices';
import { budgetHeroCopy, planHeadroomLine } from '../budgetCopy';
import { buildBudgetRecoveryPlan } from '../budgetRecovery';
import { budgetOverPanel } from '../budgetOverPanel';
import { hostSpending } from '../hostSpending';
import { guestCountFor } from '../guestCountFor';
import { perHeadFor, perHeadRange, perHeadText } from '../perHead';
import { lineFigureText } from '../shoppingPriceRule';
import { formatCurrency } from '../currency';
import { sizingRange } from '../playbooks';

const usd = (n) => formatCurrency(n);
// The live mid plan's engine figures (cents, as hostSpending keeps them).
const MID = { planned: 600, expected: 509.5, committed: 291.5, spent: 141.5 };
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const plan = (extra) => ({ id: 'tbna', name: 'Test Friendsgiving', type: 'Friendsgiving', date: '2027-11-25', startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], dietaryNoted: true, foodChoices: FC, ...extra });

describe('moneyFigures is the one money model', () => {
  test('each base figure is rounded once: paid to the cent, an estimated total to whole dollars', () => {
    const mf = moneyFigures(MID);
    expect(mf.spent).toBe(141.5);
    expect(mf.expected).toBe(510);
    const messy = moneyFigures({ planned: 600.004, expected: 509.499, committed: 291.506, spent: 141.4949 });
    expect([messy.planned, messy.expected, messy.committed, messy.spent]).toEqual([600, 510, 291.51, 141.49]);
    expect(messy.booked).toBe(150.02);
    expect(messy.headroom).toBe(90);
  });

  test('spent + booked + still estimated = expected', () => {
    const mf = moneyFigures(MID);
    expect(mf.booked).toBe(150);
    expect(mf.estimated).toBe(218.5);
    expect(mf.spent + mf.booked + mf.estimated).toBe(mf.expected);
    const messy = moneyFigures({ planned: 600, expected: 509.499, committed: 291.506, spent: 141.4949 });
    expect(Math.round((messy.spent + messy.booked + messy.estimated) * 100)).toBe(Math.round(messy.expected * 100));
  });

  test('left = budget − expected, from the rounded figures', () => {
    const mf = moneyFigures(MID);
    expect(mf.headroom).toBe(90);
    expect(mf.headroom).toBe(mf.planned - mf.expected);
    expect(mf.leftToSpend).toBe(mf.expected - mf.spent);
  });

  test('there is no second "left": budget − committed is gone', () => {
    const mf = moneyFigures(MID);
    expect(mf).not.toHaveProperty('unpledged');
    expect(MONEY_LABELS).not.toHaveProperty('unpledged');
    expect(Object.values(MONEY_LABELS).join(' ')).not.toMatch(/spoken for|not yet spent or booked/i);
  });

  test('the parts add up for every real plan the engine prices', () => {
    const evs = [
      plan({ totalBudget: 600, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }],
        foodGot: { p_turkey: true }, foodLocked: { p_turkey: 41.5 }, foodReal: { p_turkey: true } }),
      plan({ totalBudget: 200 }),
      plan({ totalBudget: 100.5, budget: [{ id: 'a', category: 'Flowers', actual: 50.25 }] }),
    ];
    for (const ev of evs) {
      const sp = hostSpending(ev);
      const mf = moneyFigures({ planned: sp.total, expected: sp.expected, committed: sp.committed, spent: sp.spent });
      const c = (x) => Math.round(x * 100);
      expect(c(mf.spent) + c(mf.booked) + c(mf.estimated)).toBe(c(mf.expected));
      expect(c(mf.headroom)).toBe(c(mf.planned) - c(mf.expected));
    }
  });
});

describe('the bar is drawn from moneyFigures and says left = budget − expected', () => {
  test('under budget: three segments on the budget\'s scale, the rest is left', () => {
    const bar = moneyBar(moneyFigures(MID));
    expect(bar.over).toBe(false);
    expect(bar.segments.map((s) => s.key)).toEqual(['spent', 'booked', 'estimated']);
    expect(bar.segments.reduce((t, s) => t + s.amount, 0)).toBe(510);
    expect(bar.left).toBe(90);
    expect(bar.key).toBe('$141.50 paid · $150 booked but not paid · $219 still estimated · $90 left');
    expect(bar.linePct).toBe(100);
  });

  test('over budget: the scale is the expected cost and the budget is the line inside it', () => {
    const bar = moneyBar(moneyFigures({ planned: 200, expected: 268, committed: 0, spent: 0 }), { estimated: true });
    expect(bar.over).toBe(true);
    expect(bar.left).toBe(-68);
    expect(bar.linePct).toBeCloseTo((200 / 268) * 100, 5);
    expect(bar.key).toBe('$268 expected (est.) · $0 paid · your budget $200 is the line');
  });

  test('no budget, no bar', () => {
    expect(moneyBar(moneyFigures({ planned: 0, expected: 268 }))).toBeNull();
  });
});

describe('one sentence for the parts (class D)', () => {
  test('the sheet names expected, its parts, and what is still to pay', () => {
    expect(moneyPartsLine(moneyFigures(MID))).toBe('$510 expected: $141.50 paid, $150 booked but not paid and $219 still estimated. $369 still to pay.');
  });
  test('parts that are zero are not listed', () => {
    expect(moneyPartsLine(moneyFigures({ planned: 200, expected: 268, committed: 0, spent: 0 }))).toBe('$268 expected: $268 still estimated. $268 still to pay.');
  });
  test('the headline label reads off the same figures', () => {
    expect(headroomLabel(moneyFigures(MID))).toBe(MONEY_LABELS.headroomUnder);
  });
});

describe('the narrative reads the same rounded figures (class E)', () => {
  test('budgetHeroCopy says booked as spent + booked does, to the same cent', () => {
    const ev = plan({ totalBudget: 600, vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }],
      foodGot: { p_turkey: true }, foodLocked: { p_turkey: 41.5 }, foodReal: { p_turkey: true } });
    const c = budgetHeroCopy(ev);
    const sp = c.numbers;
    const mf = moneyFigures({ planned: sp.total, expected: sp.expected, committed: sp.committed, spent: sp.spent });
    expect(c.line).toContain(moneyPartsLine(mf).split('. ')[0]);
    expect(`${c.title} ${c.line}`).not.toMatch(/spoken for|of it booked/);
  });
});

describe('the suggested budget is the figure the question lights (class C)', () => {
  test('suggestedBudget = budgetChoices cta.lit, never the band\'s middle alone', () => {
    const ev = plan({});
    const bc = budgetChoices(ev);
    expect(bc).not.toBeNull();
    expect(suggestedBudget(ev)).toBe(bc.cta.lit);
    if (bc.expected > bc.typical) expect(suggestedBudget(ev)).toBeGreaterThanOrEqual(bc.expected);
  });
  test('null when there is no band to suggest from', () => {
    expect(suggestedBudget({})).toBeNull();
  });
});

describe('each budget choice says how it sits against the plan (class K)', () => {
  test('a tier under the plan\'s cost says so; the lit one says it covers it', () => {
    const bc = budgetChoices(plan({}));
    const exp = Math.round(bc.expected);
    expect(exp).toBeGreaterThan(0);
    for (const c of bc.choices) {
      expect(!!c.under).toBe(c.amount < exp);   // only a shortfall is marked for the warning color
      if (c.amount < exp) expect(c.note).toBe(`Less than your plan’s ${usd(exp)}`);
      else if (c.lit && c.key !== 'covers') expect(c.note).toBe(`Covers your plan’s ${usd(exp)}`);
    }
    expect(bc.choices.some((c) => c.note)).toBe(true);
  });
});

describe('per head divides by the one head count, and names it (class I)', () => {
  test('perHeadFor reads guestCountFor', () => {
    const ev = plan({ guestEstimate: 15 });
    const n = guestCountFor(ev).count;
    expect(n).toBe(15);
    expect(perHeadFor(200, 300, ev, usd)).toBe(perHeadText(perHeadRange(200, 300, n), usd) + ' · ' + n + ' guests');
  });
  test('no count, no per head', () => {
    expect(perHeadFor(200, 300, {}, usd)).toBe('');
  });
  // GOLD-07: a roster nobody has answered is not a settled count. The per head
  // still divides by the one count; the guests it names are the range the
  // plan is sized for (lib sizingRange), as the food sheet said before class I.
  test('a silent roster is named by the range it is sized for, not as a settled count', () => {
    const ev = { id: 'g07', type: 'Reunion', guestMode: 'list', budget: [], vendors: [],
      guests: ['a', 'b', 'c', 'd', 'e', 'f'].map((name, i) => ({ id: 'g' + i, name })) };
    expect(perHeadFor(210, 548, ev, usd, sizingRange(ev))).toBe('$35–$91 a head · 0–6 guests');
    // Once they reply, it is who is coming: five yeses and two kids are 7.
    const replied = { ...ev, guests: ev.guests.map((x, i) => ({ ...x, rsvp: i === 5 ? 'No' : 'Yes', kids: i === 0 ? 2 : 0 })) };
    expect(perHeadFor(210, 548, replied, usd, sizingRange(replied))).toBe(perHeadText(perHeadRange(210, 548, 7), usd) + ' · 7 guests');
    // A settled count still reads as one number.
    const fifteen = plan({ guestEstimate: 15 });
    expect(perHeadFor(200, 300, fifteen, usd, sizingRange(fifteen))).toBe(perHeadText(perHeadRange(200, 300, 15), usd) + ' · 15 guests');
  });
});

describe('a shopping row prints the figure the totals count (class J)', () => {
  test('a range says the one figure it counts, then the range', () => {
    expect(lineFigureText({ id: 'x', low: 20, high: 80 }, null, usd)).toBe('about $50 ($20–$80) est.');
  });
  test('when both ends match, one number', () => {
    expect(lineFigureText({ id: 'x', low: 15, high: 15 }, null, usd)).toBe('about $15 est.');
  });
});

describe('"plan" never means the budget, and the over panel\'s tick is "your budget" (class G)', () => {
  test('After\'s line names the budget and says left', () => {
    expect(planHeadroomLine({ planned: 600, expected: 509.5, committed: 291.5 }, false)).toBe('$90 left in your $600 budget, expected — some of it is still an estimate.');
    expect(planHeadroomLine({ planned: 200, expected: 268, committed: 0 }, false)).toBe('Expected to run $68 over your $200 budget — some of it is still an estimate.');
  });
  test('the recovery headline is measured against the budget', () => {
    const p = buildBudgetRecoveryPlan(plan({ totalBudget: 200 }));
    if (p && p.headline) expect(p.headline).toMatch(/over your budget/);
  });
  test('the over panel\'s legend calls the tick "your budget"', () => {
    const ev = plan({ totalBudget: 200 });
    const panel = budgetOverPanel({ planned: 200, spend: hostSpending(ev) });
    expect(panel).not.toBeNull();
    expect(panel.tick).toBe('your budget');
  });
});

describe('no budget yet: the copy names what the plan costs (class L)', () => {
  test('the unset hero names the expected cost instead of promising it later', () => {
    const c = budgetHeroCopy(plan({}));
    expect(c.state).toBe('unset');
    const exp = moneyFigures({ expected: c.numbers.expected }).expected;
    expect(exp).toBeGreaterThan(0);
    expect(`${c.title} ${c.line}`).toBe(`No budget yet. The plan is expected to cost about ${usd(exp)}. Set a budget to see what’s left.`);
  });
});
