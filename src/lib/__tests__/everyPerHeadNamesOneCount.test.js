// ─── EVERY PER-HEAD LINE NAMES ONE COUNT (live check of v2026.12.05.17) ─────
//
// After #500 the food SHEET was right: a silent roster read "0–6 guests", a
// replied one "7 guests", a part-replied one "5–7 guests", a host's count
// "15 guests". But the food PAGE read "$19–$36 a head · 6 guests" on both
// roster plans (it called perHeadFor without the sizing range, so it divided
// by the six rows and ignored kids and replies), and the money sheet read
// "≈ $6–$8 a head across 16 guests" (the plan's buy-to count) beside a food
// sheet that said 15.
//
// The class: a per-head line divides by a count its caller picked. The one
// source: lib/planCosts perHeadLine, which always hands perHeadFor
// sizingRange(event). This sweep composes each surface's line the way the
// shell does (the food page and the food sheet over the all-in total, the
// money sheet over the food total) for every plan shape and asserts they name
// the same count, the count the Guests side names. The printed lines are read
// by hostv2/e2e/everyPerHeadNamesOneCount.spec.mjs.
import { perHeadLine, allInTotal } from '../planCosts';
import { perHeadBasis } from '../perHead';
import { playbookFoodPlan, playbookCapacity, sizingRange } from '../playbooks';
import { answerPlanQuestion } from '../askPlan';
import { formatCurrency } from '../currency';

const usd = (n) => formatCurrency(n);
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const base = (extra) => ({ id: 'ephnoc', name: 'Test Friendsgiving', type: 'Friendsgiving', date: '2027-11-25', startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', budget: [], vendors: [], timeline: [], dietaryNoted: true, foodChoices: FC, ...extra });
const NAMES = ['Ann Example', 'Ben Example', 'Cara Example', 'Dev Example', 'Eve Example', 'Fay Example'];
const roster = (rsvp, kids = {}) => base({ guestMode: 'list', guests: NAMES.map((name, i) => ({ id: 'g' + i, name, ...(rsvp[i] ? { rsvp: rsvp[i] } : {}), kids: kids[i] || 0 })) });

// [plan, the count every per-head line must name]
const PLANS = {
  'host count': [base({ guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', guests: [] }), '15'],
  'no replies': [roster([]), '0–6'],
  // Five yeses and two kids are 7.
  replied: [roster(['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '7'],
  // Four yeses (one with two kids) and two still owed.
  partial: [roster(['Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '5–7'],
};

const named = (line) => { const m = String(line).match(/ a head · (.+) guests$/); return m ? m[1] : null; };

const surfaces = (ev) => {
  const fp = playbookFoodPlan(ev);
  const cap = playbookCapacity(ev);
  const all = allInTotal(fp, cap);
  return {
    fp,
    // PartsKitV2 FoodPage's lead and the food sheet's hero: the all-in total.
    'food page': perHeadLine(all.low, all.high, ev, usd),
    'food sheet': perHeadLine(all.low, all.high, ev, usd),
    // The money sheet's food row: the food total.
    'money sheet': perHeadLine(fp.foodLow, fp.foodHigh, ev, usd),
  };
};

describe('every per-head line names the one count', () => {
  for (const [key, [ev, want]] of Object.entries(PLANS)) {
    test(`${key}: food page, food sheet and money sheet all name ${want} guests`, () => {
      const s = surfaces(ev);
      expect(s.fp.hasRealCount).toBe(true);   // premise: the plan has a count to divide by
      const KEYS = ['food page', 'food sheet', 'money sheet'];
      // Each surface with the count its line names, so a failure says which one.
      expect(KEYS.map((k) => [k, named(s[k]), s[k]]).map(([k, n]) => [k, n])).toEqual(KEYS.map((k) => [k, want]));
      // The food page and the food sheet print the same all-in line.
      expect(s['food page']).toBe(s['food sheet']);
    });

    test(`${key}: the count is the one the Guests side names`, () => {
      const sized = sizingRange(ev);
      const b = perHeadBasis(ev, sized);
      expect(b.label).toBe(want);
      // On a guest list the replies size it; on a count, the host's own number.
      if (ev.guestMode === 'list') expect(b.label).toBe(sized.label);
    });

    test(`${key}: the Ask answer per person names it too`, () => {
      const fp = playbookFoodPlan(ev);
      const b = perHeadBasis(ev, sizingRange(ev));
      const r = answerPlanQuestion('what is the food per person?', {
        foodPlan: { foodLow: fp.foodLow, foodHigh: fp.foodHigh, perHeadLow: Math.round(fp.foodLow / b.heads), perHeadHigh: Math.round(fp.foodHigh / b.heads), guests: fp.guests, perHeadGuests: b.label },
        guests: fp.guests,
      });
      expect(r.answer).toMatch(new RegExp(`for ${want} guests\\.$`));
    });
  }

  test('the divisor is the count it names: a silent roster divides by its top, a replied one by who is coming', () => {
    const [silent] = PLANS['no replies'];
    const [replied] = PLANS.replied;
    expect(perHeadBasis(silent, sizingRange(silent)).heads).toBe(6);
    expect(perHeadBasis(replied, sizingRange(replied)).heads).toBe(7);
    const [count] = PLANS['host count'];
    expect(perHeadBasis(count, sizingRange(count)).heads).toBe(15);
  });

  test('no count, no per head', () => {
    expect(perHeadLine(200, 300, {}, usd)).toBe('');
  });
});
