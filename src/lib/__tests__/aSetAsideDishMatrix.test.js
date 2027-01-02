// A DISH THE PORK RULE SETS ASIDE, AND WHAT COMES WITH IT: THE WHOLE MATRIX (review rounds 2 and 3, 1/2/2027).
//
//   who skipped   rule (dish) · host (dish) · host (dish, halal) · host (part) · host (part, while the rule holds the dish)
//   bought        nothing · dish ticked · dish paid $45 · part ticked · part paid $45
//   brought by    nobody · a potluck · a named friend
//   Bring back    not tapped · on the dish row · on the part row
//
// Every cell of every charcuterie dish with parts is built and read: what is skipped, what Bring back saves, who brings each line, the price note,
// the money, the buy steps and the Bringing list.
import { ALL_PLAYBOOKS, playbookFoodPlan, playbookTasks } from '../playbooks';
import { shoppingSpent } from '../shoppingSpent';
import { bringingRows, restoreLine } from '../foodBringing';
import { canBeNamed, nameFoodPatch, takeMyselfPatch } from '../whoBrings';

const CHARCUTERIE = /charcuterie|cured meats/i;
const ev = (type, over = {}) => ({ id: 'ev', type, date: '2099-01-10', createdAt: '2098-10-01', guestMode: 'count', guestCount: 20, guestEstimate: 20, guestCountSource: 'host', guestCountLocked: true, guests: [], vendors: [], foodChoices: {}, ...over });
const lineOf = (e, id) => playbookFoodPlan(e).list.find((l) => l.id === id);
const pbOf = (type) => ALL_PLAYBOOKS.find((p) => p.type === type);
const onList = ALL_PLAYBOOKS.flatMap((p) => (p.purchases || []).filter((l) => lineOf(ev(p.type), l.id)).map((l) => ({ type: p.type, id: l.id, item: l.item, partOf: l.partOf })));
const dishes = onList.filter((l) => !l.partOf && CHARCUTERIE.test(l.item));
const fixtures = onList.filter((l) => l.partOf && dishes.some((d) => d.type === l.type && d.id === l.partOf)).map((l) => [l.type, l.partOf, l.id]);
// The first answer in the playbook that hands this dish to the guests, as a potluck does.
const potluckFor = (type, dish) => {
  for (const d of pbOf(type).decisions || []) {
    for (const o of d.options || []) {
      if (typeof o !== 'string') continue;
      const l = lineOf(ev(type, { foodChoices: { [d.id]: o } }), dish);
      if (l && l.broughtByCommunity) return { [d.id]: o };
    }
  }
  return null;
};

const SKIPS = {
  'rule, dish': { halal: true, skip: () => ({}) },
  'host, dish': { halal: false, skip: (d) => ({ [d]: true }) },
  'host, dish, halal': { halal: true, skip: (d) => ({ [d]: true }) },
  'host, part': { halal: false, skip: (d, p) => ({ [p]: true }) },
  'rule, dish and host, part': { halal: true, skip: (d, p) => ({ [p]: true }) },
};
const paidKeys = (id) => ({ foodGot: { [id]: true }, foodReal: { [id]: true }, foodLocked: { [id]: 45 } });
const BOUGHT = {
  nothing: () => ({}),
  'dish ticked': (d) => ({ foodGot: { [d]: true } }),
  'dish paid': (d) => paidKeys(d),
  'part ticked': (d, p) => ({ foodGot: { [p]: true } }),
  'part paid': (d, p) => paidKeys(p),
};

test('(premise) the matrix has its dishes, and a potluck for at least two of them', () => {
  expect(fixtures.length).toBeGreaterThanOrEqual(5);
  expect(new Set(fixtures.filter(([t, d]) => potluckFor(t, d)).map(([t]) => t)).size).toBeGreaterThanOrEqual(2);
});

let stepsSeen = 0; // some parts have a buy step and some do not; the check below must not be empty over all of them
test.each(fixtures)('%s: %s with %s, every cell', (type, dish, part) => {
  const potluck = potluckFor(type, dish);
  const BRINGERS = { nobody: {}, ...(potluck ? { potluck: { foodChoices: potluck } } : {}), friend: { foodOwner: { [dish]: 'Dana' } } };
  const wrong = [];
  let cells = 0;
  Object.entries(SKIPS).forEach(([skipName, s]) => Object.entries(BOUGHT).forEach(([boughtName, bought]) => Object.entries(BRINGERS).forEach(([bringer, over]) => ['none', 'dish', 'part'].forEach((tap) => {
    const base = ev(type, { ...over, ...bought(dish, part), foodSkip: s.skip(dish, part), ...(s.halal ? { dietCounts: { Halal: 1 } } : {}) });
    let e = base;
    const want = { ...base.foodSkip };
    if (tap !== 'none') {
      const id = tap === 'dish' ? dish : part;
      const plan = playbookFoodPlan(base);
      const row = plan.list.find((l) => l.id === id);
      if (!row.skipped) return; // no Bring back on a row that is not skipped
      const restored = restoreLine(base, plan, row);
      e = { ...base, ...restored.patch };
      const ruleNeedsYes = s.halal && !boughtName.startsWith('dish');
      const back = (key, needsYes) => { delete want[key]; if (needsYes) want[key] = false; };
      if (tap === 'dish') back(dish, ruleNeedsYes);
      // Only the row she tapped is her yes (review 4): from the part, her skip on the dish is cleared and the table's rule still holds the dish.
      else { back(part, false); if (base.foodSkip[dish]) back(dish, false); }
      // The message names what is back: never a dish the rule sets aside again.
      const named = tap === 'dish' || (base.foodSkip[dish] && !ruleNeedsYes) ? dish : part;
      if (restored.line.id !== named) wrong.push(`${skipName} · ${boughtName} · ${bringer} · tap ${tap}: the message names ${restored.line.id}, not ${named}`);
    }
    cells += 1;
    const say = (what, got, exp) => { if (JSON.stringify(got) !== JSON.stringify(exp)) wrong.push(`${skipName} · ${boughtName} · ${bringer} · tap ${tap}: ${what} is ${JSON.stringify(got)}, not ${JSON.stringify(exp)}`); };
    say('the saved skips', e.foodSkip, want);

    const plan = playbookFoodPlan(e);
    const d = plan.list.find((l) => l.id === dish);
    const p = plan.list.find((l) => l.id === part);
    const held = s.halal && !boughtName.startsWith('dish') && e.foodSkip[dish] === undefined; // the rule has the dish off
    const dSkipped = e.foodSkip[dish] === true || held;
    const pSkipped = e.foodSkip[dish] === true || e.foodSkip[part] === true;
    say('dish skipped', !!d.skipped, dSkipped);
    say('part skipped', !!p.skipped, pSkipped);

    const dPaid = boughtName === 'dish paid';
    const pPaid = boughtName === 'part paid';
    const dBrought = bringer !== 'nobody' && !dPaid;
    const pBrought = dBrought && !pPaid; // a part follows its dish (11/23/2026)
    say('dish brought', !!d.broughtByCommunity, dBrought);
    say('part brought', !!p.broughtByCommunity, pBrought);
    say('part brought by', p.broughtBy || '', bringer === 'friend' && pBrought ? 'Dana' : '');
    say('part priced with its dish', p.pricedWith || null, held ? null : dish);
    say('money', shoppingSpent(e, plan).total, (dPaid && !dSkipped) || (pPaid && !pSkipped) ? 45 : 0);

    const asOf = '2099-01-09';
    const steps = (x) => playbookTasks(x, asOf).map((t) => t.id.replace(`pb-${x.id}-`, '')).filter((id) => id === dish || id === part);
    const now = steps(e);
    stepsSeen += now.length;
    say('new buy steps', now.filter((id) => !steps({ ...e, dietCounts: {} }).includes(id)), []);
    say('buy steps for a skipped or brought line', now.filter((id) => (id === dish ? dSkipped || dBrought : pSkipped || pBrought)), []);

    const ask = bringingRows(plan).map((r) => r.id).filter((id) => id === dish || id === part);
    say('the Bringing list', ask.sort(), [dBrought && !dSkipped && dish, held && pBrought && !pSkipped && part].filter(Boolean).sort());
  }))));
  expect(wrong.slice(0, 12)).toEqual([]);
  expect(cells).toBeGreaterThan(80);
});

test('(premise) the buy steps were there to be read', () => {
  expect(stepsSeen).toBeGreaterThan(0);
});

// The charcuterie that is itself a part (meats inside an appetizer dish): the rule skips the part, and the dish stays.
const children = onList.filter((l) => l.partOf && CHARCUTERIE.test(l.item)).map((l) => [l.type, l.partOf, l.id]);
test.each(children)('%s: %s keeps its place, its charcuterie part %s comes back alone, with the dish’s bringer', (type, dish, part) => {
  expect(children.length).toBeGreaterThanOrEqual(3);
  const potluck = potluckFor(type, dish);
  [{}, ...(potluck ? [{ foodChoices: potluck }] : []), { foodOwner: { [dish]: 'Dana' } }].forEach((over) => {
    const e = ev(type, { ...over, dietCounts: { Halal: 1 } });
    const plan = playbookFoodPlan(e);
    const row = plan.list.find((l) => l.id === part);
    const d = plan.list.find((l) => l.id === dish);
    expect([row.skipped, d.skipped]).toEqual([true, false]);
    expect([!!row.broughtByCommunity, row.broughtBy || '']).toEqual([!!d.broughtByCommunity, d.broughtBy || '']);
    const after = { ...e, ...restoreLine(e, plan, row).patch };
    expect(after.foodSkip).toEqual({ [part]: false });
    expect(lineOf(after, part).skipped).toBe(false);
  });
});

// A part that stands alone can be handed to someone else, or taken back, from its own row. While its dish is on the list it still cannot.
test.each(fixtures)('%s: %s aside, %s is hers to hand on or keep', (type, dish, part) => {
  const halal = ev(type, { dietCounts: { Halal: 1 }, foodOwner: { [dish]: 'Dana' } });
  const row = (e) => lineOf(e, part);
  const named = { ...halal, ...nameFoodPatch(halal, part, 'Sam') };
  expect([row(named).broughtBy, bringingRows(playbookFoodPlan(named)).some((r) => r.id === part)]).toEqual(['Sam', true]);
  const kept = { ...halal, ...takeMyselfPatch(halal, part) };
  expect(!!row(kept).broughtByCommunity).toBe(false);
  if (!pbOf(type).noFoodHandOff) {
    expect(canBeNamed(halal, row(halal))).toBe(true);
    expect(canBeNamed(ev(type), row(ev(type)))).toBe(false);
  }
});
