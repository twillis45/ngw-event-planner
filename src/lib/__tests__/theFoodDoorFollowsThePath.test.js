// ─── THE FOOD DOOR FOLLOWS THE PATH (coordinator ruling, 12/2/2026) ──────────
//
// Ruling under the owner's standing rules, on the case where the old door rule
// and the food page disagreed (menu settled, buying left, 8 brought dishes
// unnamed): "Naming who brings what before shopping is the better order for a
// host. You can't finish a shopping list until you know which 8 dishes friends
// are covering, and shopping first risks buying what someone is already
// bringing. #221's point was one source, not that order." So the door and the
// page's lit step come from one reader, the food path (lib/partPaths
// FOOD_PART), and foodSheetKind's ordering no longer decides.
import { foodDoorKind, foodPathState, FOOD_PART } from '../partPaths';
import { partPath } from '../partPath';
import { playbookFoodPlan, hostBuysLine } from '../playbooks';
import { bringingRows } from '../foodBringing';

const TG = (extra = {}) => ({
  id: 'tg', type: 'Thanksgiving Hosting', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host',
  guests: [{ id: 'g1', name: 'Jordan Pike', rsvp: 'Yes' }], ...extra,
});
const ALL_SET = {
  hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
  turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone',
  diets_table: 'Nobody — the traditional menu works for everyone',
  drinks: 'Wine with dinner, sparkling cider for everyone',
  service_style: 'Sit-down — everyone at the table',
  serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local',
};
const SECTION = { approach: 'foodplan', menu: 'foodplan', diet: 'foodplan', bring: 'bringing', list: 'food', bought: 'food' };
const lit = (ev) => { const p = playbookFoodPlan(ev); return partPath(FOOD_PART, foodPathState(ev, p), {}).current; };

test('THE RULED CASE: menu settled, buying left, brought dishes unnamed → Bringing, where the page is lit', () => {
  const ev = TG({ foodChoices: ALL_SET });
  const p = playbookFoodPlan(ev);
  expect(bringingRows(p).some((r) => !r.broughtBy)).toBe(true); // premise: dishes unnamed
  expect(p.list.some((i) => hostBuysLine(i))).toBe(true); // premise: buying left
  expect(lit(ev)).toBe('bring');
  expect(foodDoorKind(ev, p)).toBe('bringing');
});

test('a menu question open → Your choices, as the page lights the menu', () => {
  const ev = TG();
  expect(SECTION[lit(ev)]).toBe('foodplan');
  expect(foodDoorKind(ev)).toBe('foodplan');
});

test('menu settled, every dish named, buying left → the list', () => {
  const base = TG({ foodChoices: ALL_SET });
  const named = Object.fromEntries(bringingRows(playbookFoodPlan(base)).map((r) => [r.id, 'Jordan Pike']));
  const ev = { ...base, foodOwner: named };
  expect(SECTION[lit(ev)]).toBe('food');
  expect(foodDoorKind(ev)).toBe('food');
});

test('the door is the path, case by case: one reader', () => {
  const base = TG({ foodChoices: ALL_SET });
  const p = playbookFoodPlan(base);
  const got = Object.fromEntries(p.list.filter((i) => hostBuysLine(i)).map((i) => [i.id, true]));
  const named = Object.fromEntries(bringingRows(p).map((r) => [r.id, 'Jordan Pike']));
  for (const ev of [TG(), base, { ...base, foodGot: got }, { ...base, foodOwner: named }, { ...base, foodGot: got, foodOwner: named }]) {
    expect(foodDoorKind(ev)).toBe(SECTION[lit(ev)] || 'food');
  }
});
