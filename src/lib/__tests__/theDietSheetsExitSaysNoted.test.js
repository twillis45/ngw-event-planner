// ─── THE DIETARY SHEET'S EXIT SETTLES THE STEP (NYE-25 #82, #118) ────────────────────────────
// Counting 1 vegetarian, 1 pescatarian and 1 gluten-free never completed "Note dietary needs":
// the step finishes only through "That's everyone — noted", a small key at the bottom of a long
// scrolled sheet. The sheet's pinned exit bar is always reachable, so while counts exist and the
// host has not noted them, that bar is the note; otherwise it is a plain Done.
const { dietDrillExit } = require('../dietReopen');
const { dietaryNoted } = require('../playbooks');

const ev = (over) => ({ id: 'e1', type: 'newYearsEveParty', name: 'NYE', guests: [], ...over });

describe('the dietary sheet exit', () => {
  test('counts entered and not noted: the exit is the note', () => {
    const e = ev({ dietCounts: { Vegetarian: 1, Pescatarian: 1, 'Gluten-free': 1 } });
    expect(dietaryNoted(e)).toBe(false);
    expect(dietDrillExit(e)).toEqual({ kind: 'note', label: 'That’s everyone — noted' });
  });
  test('nothing counted: the exit is Done, it does not claim everyone was noted', () => {
    expect(dietDrillExit(ev({}))).toEqual({ kind: 'done', label: 'Done' });
  });
  test('already noted: the exit is Done', () => {
    const e = ev({ dietCounts: { Vegetarian: 1 }, dietaryNoted: true });
    expect(dietDrillExit(e)).toEqual({ kind: 'done', label: 'Done' });
  });
});
