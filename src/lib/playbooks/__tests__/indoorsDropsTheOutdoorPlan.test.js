// INDOORS DROPS THE OUTDOOR PLAN (owner report, 12/12/2026): "I ran a playbook,
// chose INDOOR for location, it was a BBQ-related event and the rest of the
// playbook assumed guests were outside." The host's indoors answer
// (event.indoorOutdoor, the one store the Space sheet's chips and every place
// call write) now reaches the playbook itself: no canopy, no forecast watch, no
// bug spray, no rain call, and the grill becomes "how is the hot food getting
// cooked?" with honest indoor answers. One shared rule (playbooks/placeAdjust.js),
// so every playbook with outdoor rows is covered, and outside keeps them all.
import {
  playbookChecklist, playbookRisks, playbookDayOfChecklist, playbookRunOfShow,
  playbookDecisionBoard, playbookFoodPlan, playbookCapacity, playbookDecisionOptions,
} from '../index';

const OUTDOOR = /canop(?:y|ies)|bug spray|sunscreen|citronella|mosquito|tent rental|forecast|rain (?:plan|call|fallback)|yard games|park shelter|shade \+ seating|weather check/i;
const GRILL_SETUP = /light the (?:grill|coals|chimney|pit)|fire up the grill|charcoal|propane|scrape the grill/i;

const ev = (type, indoorOutdoor, extra = {}) => ({
  id: 'e', name: type, type, date: '2026-07-18', startTime: '15:00', guestCount: 20, guests: [], vendors: [],
  venue: 'Our house', indoorOutdoor, ...extra,
});

// Everything a host reads about the plan, as one string per reader.
function surfaces(e) {
  const asOf = '2026-07-01';
  const s = (fn) => { try { return JSON.stringify(fn() || null); } catch (err) { return `THREW ${err.message}`; } };
  return {
    checklist: s(() => (playbookChecklist(e, asOf) || []).map((r) => r.task)),
    risks: s(() => { const r = playbookRisks(e); return ((r && r.items) || []).map((x) => `${x.trigger} ${x.mitigation}`); }),
    dayOf: s(() => ((playbookDayOfChecklist(e) || {}).items || []).map((i) => `${i.label} ${i.detail}`)),
    runOfShow: s(() => (playbookRunOfShow(e) || []).map((r) => r.segment)),
    decisions: s(() => { const b = playbookDecisionBoard(e, asOf); return [...b.open, ...b.locked].map((d) => `${d.label} ${d.ask || ''}`); }),
    food: s(() => ((playbookFoodPlan(e) || {}).list || []).map((x) => x.item || x.name)),
    rentals: s(() => { const c = playbookCapacity(e); return ((c && c.items) || []).map((x) => x.item); }),
  };
}

const COOKOUTS = [
  ['The Cookout', {}],
  ['Juneteenth Cookout', {}],
  ['Get-Together', { foodChoices: { format: 'Cookout / grill', food_style: 'Host grills everything' } }],
];

describe.each(COOKOUTS)('%s answered indoors', (type, extra) => {
  const inside = surfaces(ev(type, 'indoor', extra));
  test.each(Object.keys(inside))('%s assumes nobody is outside', (k) => {
    expect(inside[k]).not.toMatch(/THREW/);
    expect(inside[k]).not.toMatch(OUTDOOR);
    expect(inside[k]).not.toMatch(GRILL_SETUP);
  });
  test('the cook question asks where the cooking happens, with indoor answers', () => {
    const opts = (playbookDecisionOptions(ev(type, 'indoor', extra), 'cook_method') || {}).options || [];
    expect(opts).toEqual(expect.arrayContaining(['Oven or stovetop indoors', 'Store-bought hot or delivered']));
    expect(surfaces(ev(type, 'indoor', extra)).decisions).toMatch(/How is the hot food getting cooked\?/);
  });
});

describe.each(COOKOUTS)('%s answered outside keeps the outdoor plan', (type, extra) => {
  const outside = surfaces(ev(type, 'outdoor', extra));
  test('canopy, forecast and bug spray are still on it', () => {
    expect(Object.values(outside).join(' ')).toMatch(OUTDOOR);
    expect(Object.values(outside).join(' ')).toMatch(GRILL_SETUP);
  });
});

test('indoors, picking the grill outside brings the grill rows back and nothing else', () => {
  const e = ev('The Cookout', 'indoor', { foodChoices: { cook_method: 'Grill or smoker outside' } });
  const all = Object.values(surfaces(e)).join(' ');
  expect(all).toMatch(GRILL_SETUP);
  expect(all).not.toMatch(OUTDOOR);
});

test('silence is not indoors: an unanswered place keeps the outdoor rows', () => {
  expect(Object.values(surfaces(ev('The Cookout', undefined))).join(' ')).toMatch(OUTDOOR);
});
