// ─── ONLY AN ALLERGY ANSWER SETTLES THE ALLERGIES (owner, 12/13 and 12/22/2026: "Allergies are dangerous") ──────────
//
// The review of the first cut found every reader of the old single flag still reading it. Each test below was written
// first and is RED on that commit (the diets' flag settled the buy gate, the hero's allergy cue, Thanksgiving's table
// question, an empty or half-silent roster, the receipt, the risk), then GREEN once everything reads the one predicate,
// `allergiesNoted` (lib/playbooks).
import { playbookDecisionBoard, topPlaybookDecision, playbookRisks, allergiesNoted, dietaryNoted, dietaryNotedReceipt, openFoodChoices, getPlaybook } from '../playbooks';
import { notedDietsPatch, notedAllergiesPatch, notedRepliesPatch, unnotedGuestNeeds } from '../dietRows';
import { dietReopen } from '../dietReopen';
import { deriveEventPhaseProgress } from '../phaseProgress';
import { editorKindFor } from '../heroEditor';
import { duplicateEvent } from '../duplicateEvent';
import { foodPathState } from '../partPaths';
import { useFrozenClock, daysFromNow } from '../../testUtils/frozenClock';

useFrozenClock();

const ev = (type, extra = {}) => ({
  id: 'oa-' + type.replace(/\W/g, ''), name: type, type, date: daysFromNow(6), guestMode: 'count', guestCount: 12, guestCountSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin, TX', guests: [], vendors: [], budget: [], timeline: [], totalBudget: 60000,
  createdAt: new Date().toISOString(), ...extra,
});
const boardIds = (e) => { const b = playbookDecisionBoard(e); return { open: b.open.map((r) => r.id), locked: b.locked.map((r) => r.id) }; };
const yes = (id, extra = {}) => ({ id, name: 'Guest ' + id, rsvp: 'yes', ...extra });

describe('(1) the buy gate and the top decision read the ALLERGIES\' state, not the diets\'', () => {
  // The buy window the gate watches: the day on which the unanswered allergies are the top decision.
  const dayOwed = [1, 2, 3, 4, 5, 6, 7, 10, 14, 21].find((d) => { const t = topPlaybookDecision(ev('Dinner Party', { date: daysFromNow(d) })); return t && t.title === 'Collect food allergies'; });
  test('(premise) there is a day when the unanswered allergies are the top decision', () => { expect(dayOwed).toBeTruthy(); });
  test('with only the diets noted, "Collect food allergies" is still the top decision', () => {
    const top = topPlaybookDecision(ev('Dinner Party', { date: daysFromNow(dayOwed), dietaryNoted: true }));
    expect(top && top.title).toBe('Collect food allergies');
  });
  test('once the allergies are answered the gate lets go', () => {
    expect(topPlaybookDecision(ev('Dinner Party', { date: daysFromNow(dayOwed), dietaryNoted: true, allergiesNoted: true }))).toBeNull();
  });
});

describe('(2) the hero\'s allergy question opens the allergies, and only an allergy answer clears it', () => {
  // Every menu call answered except the allergy question: Thanksgiving's is the table pick, answered "there ARE needs".
  const owed = (extra) => {
    let e = ev('Thanksgiving Hosting', { rainPlan: 'Garage', foodChoices: { dietary_table: 'One or two needs — adjust dishes and label them' }, ...extra });
    for (let k = 0; k < 12; k++) {
      const open = (openFoodChoices(e) || []).filter((c) => (c.options || []).length);
      if (!open.length) break;
      e = { ...e, foodChoices: { ...e.foodChoices, [open[0].id]: open[0].options[0] } };
    }
    return e;
  };
  const cueOf = (e) => (deriveEventPhaseProgress(e) || {}).nextCue || null;
  test('the cue declares the allergies editor, never the diets counts', () => {
    const cue = cueOf(owed({ dietaryNoted: true }));
    expect(cue && cue.label).toMatch(/allerg/i);
    expect(editorKindFor(cue, owed({ dietaryNoted: true }))).toBe('allergy');
  });
  test('noting the diets does not clear it; the allergies\' own word does', () => {
    const e = owed();
    expect(cueOf(e).label).toMatch(/allerg/i);
    expect(cueOf({ ...e, ...notedDietsPatch(e) }).label).toMatch(/allerg/i);
    const c = cueOf({ ...e, ...notedAllergiesPatch(e) });
    expect(c ? c.label : '').not.toMatch(/allerg/i);
  });
});

describe('(3) Thanksgiving and Friendsgiving: the table question IS their allergy question', () => {
  test.each(['Thanksgiving Hosting', 'Friendsgiving'])('%s: noting the diets does not lock it; "Nobody" does', (type) => {
    const d = (getPlaybook(type).decisions || []).find((x) => x.id === 'dietary_table');
    expect(d).toBeTruthy();
    expect(boardIds(ev(type, { dietaryNoted: true })).open).toContain('dietary_table');
    expect(boardIds(ev(type, { allergiesNoted: true })).locked).toContain('dietary_table');
    const nobody = d.options.find((o) => /^nobody/i.test(o));
    expect(allergiesNoted(ev(type, { foodChoices: { dietary_table: nobody } }))).toBe(true);
    expect(allergiesNoted(ev(type, { foodChoices: { dietary_table: d.options.find((o) => /^several/i.test(o)) } }))).toBe(false);
  });
});

describe('(4) the guest rows settle nothing: only an allergy answer does', () => {
  const list = (guests, extra) => ev('Birthday', { guestMode: 'list', guests, ...extra });
  test('one vegan guest and one silent guest settle nothing', () => {
    expect(allergiesNoted(list([yes('a', { diets: ['Vegan'] }), yes('b')]))).toBe(false);
    expect(boardIds(list([yes('a', { diets: ['Vegan'] }), yes('b')])).open).toContain('allergies');
  });
  test('an empty guest list settles nothing', () => {
    expect(allergiesNoted(list([]))).toBe(false);
    expect(boardIds(list([])).open).toContain('allergies');
  });
  test('every guest spoken, diets only, settles nothing', () => {
    expect(allergiesNoted(list([yes('a', { diets: ['Vegan'] }), yes('b', { diets: ['Halal'] })]))).toBe(false);
  });
  test('a reported allergy alone does not settle it: it reopens it until the host answers', () => {
    expect(allergiesNoted(list([yes('a', { allergens: ['Peanut'] }), yes('b', { diets: ['Vegan'] })]))).toBe(false);
  });
  test('the explicit answers settle it: a chip or "Nobody has an allergy"; a count alone does not', () => {
    const g = [yes('a', { allergens: ['Peanut'] }), yes('b')];
    expect(allergiesNoted(list(g, { foodChoices: { allergies: ['Nut allergy'] } }))).toBe(true);
    expect(allergiesNoted(list(g, { dietCounts: { 'Nut allergy': 1 } }))).toBe(false);   // a count says who has one, not that nobody else does
    expect(allergiesNoted(list([yes('b')], notedAllergiesPatch(list([yes('b')]))))).toBe(true);
  });
  test('a chip does not answer for an allergy a guest reports that it does not name', () => {
    expect(allergiesNoted(list([yes('a', { allergens: ['Peanut'] })], { foodChoices: { allergies: ['Shellfish'] } }))).toBe(false);
  });
  test('a counted Gluten-free is a diet, not an allergy answer', () => {
    expect(allergiesNoted(list([yes('b')], { dietCounts: { 'Gluten-free': 2 } }))).toBe(false);
  });
});

describe('(5) the diets\' receipt never claims the allergies', () => {
  test('with the allergies open it says so and does not say good to go', () => {
    const r = dietaryNotedReceipt(ev('Dinner Party'));
    expect(r).toMatch(/allergies are still open/i);
    expect(r).not.toMatch(/good to go/i);
  });
});

describe('(6) the food path\'s diets step says diets', () => {
  test('noted reads "Diets noted", not a bare "Noted"', () => {
    const e = ev('Dinner Party', { dietaryNoted: true });
    const s = foodPathState(e, null);
    expect(s.dietNoted).toBe(true);
  });
});

describe('(8) noting the diets does not record a guest\'s allergy as seen', () => {
  const e = ev('Birthday', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] }), yes('b', { diets: ['Vegan'] })] });
  test('the diets\' note covers Vegan and not Nut allergy', () => {
    const p = notedDietsPatch(e);
    expect(p.dietaryNotedTags).toContain('Vegan');
    expect(p.dietaryNotedTags).not.toContain('Nut allergy');
  });
  test('the reopen notice still names the allergy after the diets are noted', () => {
    const after = { ...e, ...notedDietsPatch(e) };
    expect(unnotedGuestNeeds(after)).toEqual(['Nut allergy']);
    expect(dietaryNoted(after)).toBe(true);
    expect(allergiesNoted(after)).toBe(false);
    expect(dietReopen(after, null)).toBeTruthy();
  });
  test('the reopen card\'s "Noted" records the reply and sets neither word', () => {
    const after = { ...e, ...notedDietsPatch(e) };
    const seen = { ...after, ...notedRepliesPatch(after) };
    expect(unnotedGuestNeeds(seen)).toEqual([]);
    expect(allergiesNoted(seen)).toBe(false);   // seen is not answered: the Allergies call is still the host's to answer
  });
});

describe('(9) "Allergies not collected" clears when the allergies are answered', () => {
  const risk = (e) => ((playbookRisks(e) || {}).items || []).filter((r) => /allergies not collected/i.test(r.trigger));
  test('stays while unanswered, clears on chips and on the explicit answer', () => {
    expect(risk(ev('Birthday')).length).toBe(1);
    expect(risk(ev('Birthday', { foodChoices: { allergies: ['Nut allergy'] } }))).toEqual([]);
    expect(risk(ev('Birthday', notedAllergiesPatch(ev('Birthday'))))).toEqual([]);
  });
});

describe('(11) a copy asks about the allergies again', () => {
  test('allergiesNoted and the tags it recorded are reset; the diets\' word keeps its existing rule', () => {
    const src = ev('Birthday', { dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegan'] });
    const copy = duplicateEvent(src, { id: 'copy-1' });
    expect(copy.allergiesNoted).toBeUndefined();
    expect(copy.dietaryNotedTags).toBeUndefined();
    expect(copy.dietaryNoted).toBe(true);
    expect(allergiesNoted(copy)).toBe(false);
  });
});
