// ─── THE BUDGET FOLLOWS THE PLANNED COUNT (owner, 12/6/2026) ────────────────
//
// "For the budget question, per head figures, the budget should follow — should
// not count guest rows. It should take into account how many the event is
// actually planned for."
//
// After #508 every per-head LINE (food page, food sheet, money sheet) divided by
// one count: lib/planCosts perHeadLine → perHeadBasis(event, sizingRange(event)).
// The budget question did not. lib/budgetChoices sized its band AND divided its
// tiers by guestCountFor, which on a guest list is the number of ROWS: a roster
// of six where five said yes and one brought two kids (7 coming) got a band
// estimated for 6 and "$X a head" over 6, beside a food sheet that said 7.
//
// The one source now: lib/planCosts plannedHeads(event), the same basis the
// per-head lines use. The rule for a range is theirs: the top of it (a roster
// still owed replies is sized for everyone who could still come; "5–7" is
// sized and divided by 7). The printed budget question is read by
// hostv2/e2e/theBudgetFollowsThePlannedCount.spec.mjs.
import { budgetChoices, suggestedBudget } from '../budgetChoices';
import { budgetProposalCta } from '../budgetCopy';
import { estimateTotalRange } from '../budgetEstimator';
import { hostSpending } from '../hostSpending';
import { perHeadLine, allInTotal } from '../planCosts';
import { perHeadBasis, perHeadText, perHeadRange } from '../perHead';
import { ALL_PLAYBOOKS, playbookFoodPlan, playbookCapacity, sizingRange } from '../playbooks';
import { timeOfDayFor } from '../knownFacts';
import { spanNights } from '../dates';
import { formatCurrency } from '../currency';

const usd = (n) => formatCurrency(n);
const NAMES = ['Ann Example', 'Ben Example', 'Cara Example', 'Dev Example', 'Eve Example', 'Fay Example'];
const base = (type, extra) => ({ id: 'tbftpc', name: 'Test plan', type, date: '2027-10-14', startTime: '4:00 PM',
  venue: 'Our place', venueKind: 'home', budget: [], vendors: [], timeline: [], dietaryNoted: true, ...extra });
const roster = (type, rsvp, kids = {}) => base(type, { guestMode: 'list',
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, ...(rsvp[i] ? { rsvp: rsvp[i] } : {}), kids: kids[i] || 0 })) });

// The four plan shapes #508 named, with the count every surface names and the
// count the budget is sized for and divided by.
const SHAPES = {
  'host count': [(t) => base(t, { guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', guests: [] }), '15', 15],
  'roster, no replies': [(t) => roster(t, []), '0–6', 6],
  'roster, partial': [(t) => roster(t, ['Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '5–7', 7],
  'roster, all replied': [(t) => roster(t, ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '7', 7],
};

const named = (line) => { const m = String(line).match(/ a head · (.+) guests$/); return m ? m[1] : null; };
const TYPES = ALL_PLAYBOOKS.map((pb) => pb.type);

describe('the budget question is sized for the count the plan is sized for', () => {
  for (const [shape, [make, label, heads]] of Object.entries(SHAPES)) {
    test.each(TYPES)(`${shape} · %s`, (type) => {
      const ev = make(type);
      const b = perHeadBasis(ev, sizingRange(ev));
      // Premise: the per-head lines' count is the one this shape names.
      expect([b.label, b.heads]).toEqual([label, heads]);
      const bc = budgetChoices(ev);
      if (!bc) return;   // a type with no band has no budget question to agree
      // 1. The budget is sized for that count (the band is estimated for it).
      expect(bc.guests).toBe(heads);
      const est = estimateTotalRange({ type, guestCount: heads, date: ev.date, timeOfDay: timeOfDayFor(ev), isDestination: !!ev.isDestination, nights: spanNights(ev), lodgingFloor: bc.stayFloor });
      expect([bc.low, bc.high]).toEqual([est.lowTotal, est.highTotal]);
      // 2. Each choice's per-head divides by it, and its total ≈ per-head × it.
      for (const c of bc.choices) {
        expect([c.label, c.perHead]).toEqual([c.label, perHeadText(perHeadRange(c.amount, c.amount, heads), usd)]);
        const each = Number(String(c.perHead).replace(/[^\d]/g, ''));
        expect(Math.abs(each * heads - c.amount)).toBeLessThanOrEqual(heads / 2);
      }
      // 3. The suggested budget is sized from the same count.
      const typical = Math.round(((est.lowTotal + est.highTotal) / 2) / 100) * 100;
      const own = hostSpending(ev, 1, {});
      expect(suggestedBudget(ev)).toBe(budgetProposalCta(own.expected, typical, own.leftOut.length).lit);
      // 4. The budget question names the count the food sheet, food page and money sheet name.
      const fp = playbookFoodPlan(ev);
      const all = allInTotal(fp, playbookCapacity(ev));
      const seen = {
        'budget question': (bc.ask.grounding.match(/[Ff]or ([\d–]+) at /) || [])[1],
        'food page': named(perHeadLine(all.low, all.high, ev, usd)),
        'food sheet': named(perHeadLine(all.low, all.high, ev, usd)),
        'money sheet': named(perHeadLine(fp.foodLow, fp.foodHigh, ev, usd)),
      };
      expect(seen).toEqual({ 'budget question': label, 'food page': label, 'food sheet': label, 'money sheet': label });
    });
  }

  test('a roster sized for 7 asks the same budget as a host count of 7', () => {
    const replied = SHAPES['roster, all replied'][0]('Friendsgiving');
    const seven = base('Friendsgiving', { guestMode: 'count', guestEstimate: 7, guestCountSource: 'host', guests: [] });
    const a = budgetChoices(replied);
    const b = budgetChoices(seven);
    expect(a.tiers.map((t) => [t.label, t.amount, t.perHead])).toEqual(b.tiers.map((t) => [t.label, t.amount, t.perHead]));
  });
});
