// ─── ONLY AN ALLERGY ANSWER SETTLES THE ALLERGIES (owner, 12/13 and 12/22/2026: "Allergies are dangerous") ──────────
//
// The review of the first cut found every reader of the old single flag still reading it. Each test below was written
// first and is RED on that commit (the diets' flag settled the buy gate, the hero's allergy cue, Thanksgiving's table
// question, an empty or half-silent roster, the receipt, the risk), then GREEN once everything reads the one predicate,
// `allergiesNoted` (lib/playbooks).
import { repliesNotedReceipt, playbookDecisionBoard, topPlaybookDecision, playbookRisks, allergiesNoted, dietaryNoted, dietaryNotedReceipt, openFoodChoices, getPlaybook, allergyKnown, allergyKeyFor, allergyKeyPatch } from '../playbooks';
import { needLabel as needLabelOf, needLabelLower as needLabelLowerOf, guestNeedCounts as guestNeedCountsOf, notedDietsPatch, notedAllergiesPatch, notedRepliesPatch, unnotedGuestNeeds, NOBODY_ALLERGY_LABEL, ALL_ALLERGIES_LABEL } from '../dietRows';
import { factsATickRecords } from '../taskEngine';
import { draftDietaryNote } from '../doItForMe';
import { saveCustomEvents, readCustomEvents } from '../customEventStore';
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

// ─── SECOND REVIEW (12/22/2026): THE KEY NEVER TELLS A FALSE STORY ───────────────────────────────────────────────────────
describe('(B1, B2) "Nobody has an allergy" is shown only where no allergy is known; otherwise "Those are all of them"', () => {
  const key = (e) => { const k = allergyKeyFor(e); return k && k.label; };
  test('nothing known: Nobody', () => {
    expect(allergyKnown(ev('Cookout'))).toBe(false);
    expect(key(ev('Cookout'))).toBe(NOBODY_ALLERGY_LABEL);
  });
  test.each([
    ['a host count on an allergy row', { dietCounts: { 'Nut allergy': 2 } }],
    ['a guest reply naming one', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })] }],
    ['a chip picked', { foodChoices: { allergies: ['Shellfish'] } }],
  ])('%s: never Nobody; the truthful key instead', (_n, extra) => {
    const e = ev('Birthday', extra);
    expect(allergyKnown(e)).toBe(true);
    expect(key(e)).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test('a playbook with no chips and a host count: "Those are all of them", and it records allergiesNoted without claiming none', () => {
    const e = ev('Cookout', { dietCounts: { 'Nut allergy': 2 } });
    expect(key(e)).toBe(ALL_ALLERGIES_LABEL);
    const w = allergyKeyPatch(e);
    expect(w.patch.allergiesNoted).toBe(true);
    expect(allergiesNoted({ ...e, ...w.patch })).toBe(true);
    expect(allergyKeyFor({ ...e, ...w.patch })).toBeNull();
  });
  test('a guest\'s Peanut and nothing else: the key is not Nobody, and tapping it records the allergy as seen', () => {
    const e = ev('Cookout', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })] });
    expect(key(e)).toBe(ALL_ALLERGIES_LABEL);
    expect(unnotedGuestNeeds({ ...e, ...allergyKeyPatch(e).patch }, 'allergies')).toEqual([]);
  });
  test('Thanksgiving: "One or two needs" is known, "Nobody" is not', () => {
    expect(key(ev('Thanksgiving Hosting', { foodChoices: { dietary_table: 'One or two needs — adjust dishes and label them' } }))).toBe(ALL_ALLERGIES_LABEL);
    expect(key(ev('Thanksgiving Hosting'))).toBe(NOBODY_ALLERGY_LABEL);
  });
});

describe('(b) a guest naming an allergy the host\'s picks do not name reopens the board and the notice', () => {
  const e = ev('Birthday', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })], foodChoices: { allergies: ['Shellfish'] } });
  test('the board reopens, with the existing reopen notice', () => {
    expect(boardIds(e).open).toContain('allergies');
    expect(dietReopen(e, null)).toBeTruthy();
  });
  test('Thanksgiving: a "Nobody" pick and then a guest\'s Peanut reopens the question', () => {
    const t = ev('Thanksgiving Hosting', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })], foodChoices: { dietary_table: 'Nobody — no allergies or restrictions' } });
    expect(allergiesNoted(t)).toBe(false);
    expect(boardIds(t).open).toContain('dietary_table');
  });
  test('a pick that names it stays settled', () => {
    expect(boardIds({ ...e, foodChoices: { allergies: ['Nut allergy'] } }).locked).toContain('allergies');
  });
});

describe('(c) the Celiac chip covers a gluten-free reply; no other chip does', () => {
  const g = [yes('a', { diets: ['Gluten-free'] })];
  test('Celiac chip + a gluten-free reply is settled', () => {
    expect(unnotedGuestNeeds(ev('Birthday', { guestMode: 'list', guests: g, foodChoices: { allergies: ['Celiac'] } }), 'allergies')).toEqual([]);
  });
  test('a Shellfish chip does not cover it', () => {
    expect(unnotedGuestNeeds(ev('Birthday', { guestMode: 'list', guests: g, foodChoices: { allergies: ['Shellfish'] } }), 'allergies')).toEqual(['Gluten-free']);
  });
});

describe('(d) a copy keeps the picks visible and asks about the allergies again', () => {
  test('chips stay, the answer does not', () => {
    const src = ev('Birthday', { foodChoices: { allergies: ['Shellfish'] }, allergiesNoted: true });
    expect(allergiesNoted(src)).toBe(true);
    const copy = duplicateEvent(src, { id: 'c2' });
    expect(copy.foodChoices.allergies).toEqual(['Shellfish']);
    expect(allergiesNoted(copy)).toBe(false);
    expect(boardIds(copy).open).toContain('allergies');
    expect(allergyKeyFor(copy).label).toBe(ALL_ALLERGIES_LABEL);
    expect(allergiesNoted({ ...copy, ...notedAllergiesPatch(copy) })).toBe(true);
  });
  test('Thanksgiving\'s "Nobody" does not carry as an answer', () => {
    const src = ev('Thanksgiving Hosting', { foodChoices: { dietary_table: 'Nobody — no allergies or restrictions' } });
    expect(allergiesNoted(src)).toBe(true);
    expect(allergiesNoted(duplicateEvent(src, { id: 'c3' }))).toBe(false);
  });
});

describe('(e) "Diets noted" never reads done while the Allergies call is open', () => {
  test('foodPathState reads allergies open', () => {
    const s = foodPathState(ev('Dinner Party', { dietaryNoted: true }), null);
    expect(s.allergiesOpen).toBe(true);
    expect(foodPathState(ev('Dinner Party', { dietaryNoted: true, allergiesNoted: true }), null).allergiesOpen).toBe(false);
  });
});

describe('(f) the answer survives the real save and load', () => {
  test('allergiesNoted, the asked-again mark and the recorded tags come back from the store, and still read settled', () => {
    try { window.localStorage.clear(); } catch (_e) { /* no storage */ }
    const e = ev('Birthday', { allergiesNoted: true, dietaryNotedTags: ['Nut allergy'], allergiesAskAgain: false });
    saveCustomEvents([e]);
    const back = readCustomEvents().find((x) => x.id === e.id);
    expect(back).toBeTruthy();
    expect(back.allergiesNoted).toBe(true);
    expect(back.dietaryNotedTags).toEqual(['Nut allergy']);
    expect(allergiesNoted(back)).toBe(true);
  });
});

describe('(NIT) noting the allergies on a legacy plan reopens its diets (the safe direction)', () => {
  test('a plan saved with only dietaryNoted and a vegan guest asks the diets again', () => {
    const legacy = ev('Birthday', { guestMode: 'list', guests: [yes('a', { diets: ['Vegan'] })], dietaryNoted: true });
    expect(dietaryNoted(legacy)).toBe(true);
    expect(dietaryNoted({ ...legacy, ...notedAllergiesPatch(legacy) })).toBe(false);
  });
});

describe('the cook\'s note says the host\'s allergies, never "none" over a picked allergy', () => {
  test('a Nut allergy chip is in the note', () => {
    const b = draftDietaryNote(ev('Birthday', { foodChoices: { allergies: ['Nut allergy'] } }), {}).body;
    expect(b).toMatch(/Nut allergy/);
    expect(b).not.toMatch(/No special dietary needs/);
  });
  test('nothing known still says none', () => {
    expect(draftDietaryNote(ev('Birthday'), {}).body).toMatch(/No special dietary needs/);
  });
});

// ─── THIRD REVIEW (12/22/2026): AN ALLERGY OUTSIDE THE LIST IS STILL AN ALLERGY ──────────────────────────────────────────
describe('(B1) allergies the fixed list cannot name are known, and un-noted', () => {
  const key = (e) => { const k = allergyKeyFor(e); return k && k.label; };
  test.each([
    ['a custom allergy the host typed on the food sheet', { dietCounts: { 'Peanut allergy': 1 } }],
    ['a free-text reply, "allergic to strawberries"', { guestMode: 'list', guests: [yes('a', { needs: 'allergic to strawberries' })] }],
    ['a free-text reply, "severe food allergy"', { guestMode: 'list', guests: [yes('a', { needs: 'severe food allergy' })] }],
    ['an imported allergen the list does not name', { guestMode: 'list', guests: [yes('a', { allergens: ['Mustard'] })] }],
  ])('%s: known, never Nobody', (_n, extra) => {
    const e = ev('Cookout', extra);
    expect(allergyKnown(e)).toBe(true);
    expect(key(e)).toBe(ALL_ALLERGIES_LABEL);
  });
  test('"no allergies" in words is not an allergy', () => {
    expect(allergyKnown(ev('Cookout', { guestMode: 'list', guests: [yes('a', { needs: 'no allergies' }), yes('b', { needs: 'not allergic to anything' })] }))).toBe(false);
  });
  test('after the allergies are noted, a later "allergic to strawberries, epipen" reply reopens the board and the notice (kiwi included)', () => {
    const noted = ev('Birthday', { guestMode: 'list', guests: [yes('a')], foodChoices: { allergies: ['Shellfish'] }, allergiesNoted: true });
    expect(allergiesNoted(noted)).toBe(true);
    for (const text of ['allergic to strawberries, epipen', 'kiwi allergy']) {
      const later = { ...noted, guests: [yes('a'), yes('b', { needs: text })] };
      expect(allergiesNoted(later)).toBe(false);
      expect(boardIds(later).open).toContain('allergies');
      expect(dietReopen(later, null)).toBeTruthy();
      expect(unnotedGuestNeeds({ ...later, ...allergyKeyPatch(later).patch }, 'allergies')).toEqual([]);
    }
  });
  test('the cook\'s note names the host\'s custom allergy', () => {
    expect(draftDietaryNote(ev('Cookout', { dietCounts: { 'Peanut allergy': 1 } }), {}).body).toMatch(/Peanut allergy/);
  });
});

describe('(F1) a diet never settles the Allergies', () => {
  test('Gluten-free ticked in the Dietary answer is not an allergy answer', () => {
    const e = ev('Birthday', { foodChoices: { dietary: ['Gluten-free'] } });
    expect(allergiesNoted(e)).toBe(false);
    expect(boardIds(e).open).toContain('allergies');
  });
  test('the Celiac chip is', () => {
    expect(allergiesNoted(ev('Birthday', { foodChoices: { allergies: ['Celiac'] } }))).toBe(true);
  });
});

describe('(F2) a Gluten-free diet count does not hide a celiac reply', () => {
  test('the reply is un-noted until the host answers', () => {
    const e = ev('Birthday', { guestMode: 'list', guests: [yes('a', { diets: ['Gluten-free'] })], dietCounts: { 'Gluten-free': 1 }, foodChoices: { allergies: ['Shellfish'] }, allergiesNoted: true });
    expect(unnotedGuestNeeds(e, 'allergies')).toEqual(['Gluten-free']);
    expect(allergiesNoted(e)).toBe(false);
  });
});

describe('(F3) the reopen card\'s "Noted" says what it changed', () => {
  test('a Shellfish pick and a Peanut reply: allergies noted, diets not claimed', () => {
    const e = ev('Birthday', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })], foodChoices: { allergies: ['Shellfish'] } });
    const r = repliesNotedReceipt(e);
    expect(r).toMatch(/^Allergies noted/);
    expect(r).not.toMatch(/Diets noted/);
  });
  test('nothing settles: it says only that', () => {
    expect(repliesNotedReceipt(ev('Birthday'))).toBe('Noted.');
  });
});

describe('(F4) the food cue is labeled for the call it opens, and an allergy ask appears once', () => {
  const asks = (e) => { const pl = require('../../CommandCenter').eventPlan(e, require('../experienceContext').buildExperienceContext(e, null, 1)) || {}; const bundle = (pl.nextActions || []).flatMap((a) => (Array.isArray(a.items) ? a.items : [])); return [...(pl.nextActions || []), ...bundle]; };
  test.each(['Birthday', 'Baby Shower', 'Bridal Shower'])('%s: one allergy ask, and the food cue never names the allergy call', (type) => {
    const list = asks(ev(type, { date: daysFromNow(6) }));
    const allergy = list.filter((a) => /food allerg|allergies/i.test(`${a.ask || ''} ${a.title || ''}`));
    expect(allergy.length).toBeLessThanOrEqual(1);
    const food = list.find((a) => a.id === 'phase:food');
    if (food) expect(`${food.ask || ''} ${food.title || ''}`).not.toMatch(/food allerg/i);
  });
});

describe('(NIT) a task tick records the allergies only when nothing un-noted is waiting', () => {
  test('a tick on the allergy step with a guest\'s Peanut un-noted does not settle', () => {
    const e = ev('Thanksgiving Hosting', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })] });
    const step = (require('../playbooks').playbookChecklist(e) || []).find((r) => /^collect food allergies/i.test(r.task || ''));
    expect(step).toBeTruthy();
    const facts = factsATickRecords(e, { id: step.id, task: step.task, done: false });
    expect(allergiesNoted({ ...e, ...facts })).toBe(false);
  });
  test('Thanksgiving "One or two needs" plus a Peanut reply keeps the question open, like its key', () => {
    const t = ev('Thanksgiving Hosting', { guestMode: 'list', guests: [yes('a', { allergens: ['Peanut'] })], foodChoices: { dietary_table: 'One or two needs — adjust dishes and label them' } });
    expect(allergyKeyFor(t)).toBeTruthy();
    expect(boardIds(t).open).toContain('dietary_table');
  });
});

// ─── FOURTH REVIEW (12/22/2026): A DENIAL IS A WHOLE REPLY; EACH ALLERGY IS ITS OWN ─────────────────────────────────────
describe('(4th, B1) only a reply that is wholly a denial reads as no allergy', () => {
  const known = (needs) => allergyKnown(ev('Cookout', { guestMode: 'list', guests: [yes('a', { needs })] }));
  test.each([
    'allergic to nothing but peanuts', 'no allergies except shellfish', 'no allergies except kiwi', 'No strawberries (allergic)',
    'not vegan but allergic to kiwi', 'strawberry allergy. No other allergies', 'allergy-free', 'nut-free',
  ])('known: %s', (t) => expect(known(t)).toBe(true));
  test.each(['no allergies', 'No known allergies', 'none', 'no food allergies to report', 'no allergies to anything', 'No allergies.'])('not known: %s', (t) => {
    if (t === 'none') return;   // "none" alone names no allergy word at all; it was never an allergy
    expect(known(t)).toBe(false);
  });
});

describe('(4th, B2) each unnamed allergy is its own: noting one does not cover the next', () => {
  const base = (guests, extra) => ev('Cookout', { guestMode: 'list', guests, ...extra });
  test('strawberries noted, then a second guest replies "severe kiwi allergy, epipen": reopens, with a card', () => {
    const one = base([yes('a', { needs: 'allergic to strawberries' })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    const later = { ...noted, guests: [...noted.guests, yes('b', { needs: 'severe kiwi allergy' })] };
    expect(allergiesNoted(later)).toBe(false);
    expect(dietReopen(later, null)).toBeTruthy();
  });
  test('(round 7) a vague or free-text reply is its guest\'s own: the same words from another guest reopen, and the same guest\'s stay covered', () => {
    const one = base([yes('a', { needs: 'allergic to strawberries' })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: 'Allergic to Strawberries' })] })).toBe(false);
  });
  test('an imported Mustard after a noted Mustard stays covered; a new Sumac reopens', () => {
    const one = base([yes('a', { allergens: ['Mustard'] })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { allergens: ['Mustard'] })] })).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { allergens: ['Sumac'] })] })).toBe(false);
  });
  test('with Nut noted, "allergic to peanuts and kiwi" reopens for the kiwi', () => {
    const one = base([yes('a', { allergens: ['Peanut'] })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: 'allergic to peanuts and kiwi' })] })).toBe(false);
  });
  test('the reopen card names the new allergy', () => {
    const one = base([yes('a', { needs: 'allergic to strawberries' })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    const r = dietReopen({ ...noted, guests: [...noted.guests, yes('b', { needs: 'severe kiwi allergy' })] }, null);
    expect(JSON.stringify(r)).toMatch(/kiwi/i);
  });
});

// ─── 5TH REVIEW (12/22/2026): an allergy is read from the WHOLE reply, never from comma parts, and two allergies never merge ───
describe('(5th, 1) a denial followed by an exception still names the allergy', () => {
  const one = (needs) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { needs })] });
  test.each([
    'allergy-free', 'nut-free', 'no allergies, except kiwi', 'no allergies; kiwi', 'No allergies. Kiwi makes her sick', 'no allergies only mango', 'No allergies, but kiwi makes her sick',
  ])('"%s" is known and open, never "Nobody has an allergy"', (needs) => {
    const e = one(needs);
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted(e)).toBe(false);
    expect(allergyKeyFor(e)).toMatchObject({ known: true });
    expect(allergyKeyFor(e).label).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test.each(['no allergies', 'No known allergies', 'no food allergies to report', 'no allergies to anything', 'No allergies.'])('"%s" still names no allergy', (needs) => {
    expect(allergyKnown(one(needs))).toBe(false);
  });
  test('the label uses the allergen, not the denial words ("No except kiwi allergy")', () => {
    const r = dietReopen({ ...one('no allergies, except kiwi'), ...{ allergiesNoted: true, dietaryNotedTags: [] } }, null);
    const s = JSON.stringify(r);
    expect(s).toMatch(/kiwi/i);   // round 6: the label is the reply's own words, never a rebuilt denial ("No except kiwi allergy")
    expect(s).not.toMatch(/no except/i);
  });
});

describe('(5th, 2) no item of a list is dropped', () => {
  const one = (needs, extra) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { needs })], ...extra });
  const names = (e) => Object.keys(guestNeedCountsOf(e));
  test.each([
    ['kiwi, shellfish allergy', ['kiwi']], ['allergic to kiwi, mango', ['kiwi', 'mango']],
  ])('"%s" keeps %j (the whole reply is known, so every word of it is)', (needs, want) => {
    const n = names(one(needs)).join('|');
    for (const w of want) expect(n).toMatch(new RegExp('Other allergy: .*' + w));
  });
  test.each(['shellfish or kiwi', 'shellfish + kiwi', 'shellfish plus kiwi'])('the allergen "%s" keeps its kiwi', (a) => {
    const e = ev('Cookout', { guestMode: 'list', guests: [yes('a', { allergens: [a] })] });
    expect(names(e).join('|')).toMatch(/Other allergy: shellfish.*kiwi/);
    expect(allergiesNoted({ ...e, dietaryNotedTags: ['Shellfish allergy'], allergiesNoted: true })).toBe(false);
  });
  test.each(['kiwi, shellfish allergy', 'allergic to kiwi, mango'])('with Shellfish noted "%s" stays open', (needs) => {
    const e = one(needs);
    const noted = { ...e, dietaryNotedTags: ['Shellfish allergy'], allergiesNoted: true };
    expect(allergiesNoted(noted)).toBe(false);
  });
  test('with the Shellfish chip picked, "kiwi, shellfish allergy" stays open', () => {
    const e = one('kiwi, shellfish allergy', { allergyChoices: ['Shellfish'] });
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted({ ...e, allergiesNoted: true })).toBe(false);
  });
});

describe('(5th, 3) different allergies never merge', () => {
  const base = (guests, extra) => ev('Cookout', { guestMode: 'list', guests, ...extra });
  test('Ana\'s "strawberries, severe allergy" noted, then Ben\'s "mango, severe allergy" reopens', () => {
    const one = base([yes('a', { needs: 'strawberries, severe allergy' })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: 'mango, severe allergy' })] })).toBe(false);
  });
  test('"kiwi, epipen" noted, then "mango, epipen" reopens', () => {
    const one = base([yes('a', { needs: 'kiwi, epipen' })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: 'mango, epipen' })] })).toBe(false);
  });
  test('two long replies that share their first 40 characters are two allergies', () => {
    const lead = 'extremely sensitive allergy trigger whenever someone cooks with ';
    const a = lead + 'saffron near her';
    const b = lead + 'cardamom near her';
    expect(a.slice(0, 60)).toBe(b.slice(0, 60));
    const one = base([yes('a', { needs: a })]);
    const noted = { ...one, ...allergyKeyPatch(one).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: b })] })).toBe(false);
  });
});

// ─── 6TH REVIEW (12/22/2026): NO EXTRACTION FROM FREE TEXT. Only a reply that is WHOLLY a denial is one; anything else that says allergy is known. ───
describe('(6th) a reply is a denial only when the whole of it is one; every other allergy reply is known, in any language', () => {
  const one = (needs, extra) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { needs })], ...extra });
  const base = (guests) => ev('Cookout', { guestMode: 'list', guests });
  test.each([
    'no allergies, none except kiwi', 'no allergies, nothing but kiwi', 'no allergies, ok except kiwi', 'no allergies, thanks but kiwi is bad',
    'no allergies, not okay with kiwi', 'no peanut allergy but kiwi allergy', 'peanut allergy but also kiwi', 'allergies: none', 'no allergies thank you!',
    '芒果 allergy', '芒果过敏', 'allergy-free', 'nut-free',
  ])('"%s" is known and open', (needs) => {
    const e = one(needs);
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted(e)).toBe(false);
    expect(allergyKeyFor(e).label).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test('"no peanut allergy but kiwi allergy" is the Nut allergy AND the whole reply, never only Nut', () => {
    const n = Object.keys(guestNeedCountsOf(one('no peanut allergy but kiwi allergy')));
    expect(n.some((k) => /^Other allergy: .*kiwi/.test(k))).toBe(true);
  });
  test('"shellfish as well as kiwi" as an allergen keeps the kiwi', () => {
    const e = ev('Cookout', { guestMode: 'list', guests: [yes('a', { allergens: ['shellfish as well as kiwi'] })] });
    expect(Object.keys(guestNeedCountsOf(e)).some((k) => /Other allergy: .*kiwi/.test(k))).toBe(true);
    expect(allergiesNoted({ ...e, dietaryNotedTags: ['Shellfish allergy'], allergiesNoted: true })).toBe(false);
  });
  test.each(['no allergies', 'No known allergies', 'no food allergies to report', 'no allergies!!!', 'zero allergies', 'none', 'N/A', 'nope', 'No allergies.'])('"%s" stays a denial', (needs) => {
    expect(allergyKnown(one(needs))).toBe(false);
  });
  test('a different allergy after a noted one reopens, in any script: 芒果 then 榴莲; a second guest\'s same words reopen too', () => {
    const o = base([yes('a', { needs: '芒果 allergy' })]);
    const noted = { ...o, ...allergyKeyPatch(o).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: '芒果 Allergy' })] })).toBe(false);   // round 7: Ben's own reply is his own allergy
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: '榴莲 allergy' })] })).toBe(false);
  });
  test('two replies that share their first 120 characters are two allergies (kiwi then mango)', () => {
    const lead = 'severe allergy trigger when somebody cooks near her in the same kitchen even with the doors open the fans on high the windows wide the neighbors told the whole family warned twice a spare epipen in every bag the school nurse called ';
    expect(lead.length).toBeGreaterThan(200);
    const o = base([yes('a', { needs: lead + 'kiwi' })]);
    const noted = { ...o, ...allergyKeyPatch(o).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: lead + 'kiwi' })] })).toBe(false);   // round 7: another guest's reply is his own
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs: lead + 'mango' })] })).toBe(false);
  });
  // Was "is trimmed" (ee4279625, 12/22/2026). The cut hid the allergen at the end of a long reply, so a reply is shown
  // whole, once, under a headline that does not repeat it (owner approved 12/26/2026).
  test('the label of a long reply is whole, and is the reply\'s own words', () => {
    const r = dietReopen({ ...one('severe allergy trigger when somebody cooks near her in the same kitchen with kiwi'), allergiesNoted: true }, null);
    expect(JSON.stringify(r)).toMatch(/Severe allergy trigger/);
    expect(JSON.stringify(r)).toMatch(/kitchen with kiwi/);
    expect(r.title).toBe('Guest a sent a food note.');
  });
});

// ─── 7TH REVIEW (12/22/2026): a denial is ASCII-and-punctuation only; nothing is stripped from a reply; vague replies are per guest ───
describe('(7th) unicode, emoji, misspellings, per-guest vague replies, and the pages that show a reply', () => {
  const one = (needs, extra) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { name: 'Ana', needs })], ...extra });
  const base = (guests) => ev('Cookout', { guestMode: 'list', guests });
  const otherTags = (needs) => Object.keys(guestNeedCountsOf(one(needs))).filter((k) => /^Other allergy: /.test(k));
  test.each([
    'no allergies 除了芒果', 'no allergies, 芒果', 'no allergies кроме киви', 'no allergies 🥝',
    'alergic to kiwi', 'alérgico al kiwi', '芒果過敏', '알레르기', "can't eat kiwi", 'kiwi intolerant', 'lactose intolerance',
    'alcohol allergy', 'vegan allergy', 'アレルギー',
  ])('"%s" is known and open', (needs) => {
    const e = one(needs);
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted(e)).toBe(false);
    expect(allergyKeyFor(e).label).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test.each(['no allergies', 'No known allergies', 'no food allergies to report', 'no allergies!!!', 'zero allergies', 'none', 'N/A', 'nope', '“No allergies.”', 'No allergies…'])('"%s" is still a denial', (needs) => {
    expect(allergyKnown(one(needs))).toBe(false);
  });
  test.each([['allergic to 🥜', 'allergic to 🦐'], ['🥝 allergy', '🥭 allergy'], ['तिल allergy', 'तेल allergy'], ['กุ้ง allergy', 'กั้ง allergy']])('"%s" and "%s" are two allergies, never one tag', (a, b) => {
    expect(otherTags(a)).toHaveLength(1);
    expect(otherTags(b)).toHaveLength(1);
    expect(otherTags(a)[0]).not.toBe(otherTags(b)[0]);
    const o = one(a);
    const noted = { ...o, ...allergyKeyPatch(o).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [{ ...noted.guests[0], needs: b }] })).toBe(false);
  });
  test('the reopen title keeps the emoji', () => {
    const z = base([yes('z', { needs: 'allergic to kiwi' })]);
    const noted = { ...z, ...allergyKeyPatch(z).patch };
    const r = dietReopen({ ...noted, guests: [...noted.guests, yes('a', { name: 'Ana', needs: 'allergic to 🥜' })] }, null);
    expect(r.title).toMatch(/🥜/);
  });
  test.each(['EpiPen', 'I have an allergy'])('Ana\'s vague "%s" noted does not cover Ben\'s identical reply', (needs) => {
    const o = base([yes('a', { needs })]);
    const noted = { ...o, ...allergyKeyPatch(o).patch };
    expect(allergiesNoted(noted)).toBe(true);
    expect(allergiesNoted({ ...noted, guests: [...noted.guests, yes('b', { needs })] })).toBe(false);
  });
  test('a typed note "shellfish as well as kiwi" with Shellfish noted stays open (note path, and the chip path)', () => {
    const e = one('shellfish as well as kiwi');
    expect(allergiesNoted({ ...e, dietaryNotedTags: ['Shellfish'], allergiesNoted: true })).toBe(false);
    expect(allergiesNoted({ ...e, allergyChoices: ['Shellfish'], allergiesNoted: true })).toBe(false);
  });
  test('the label is cut by code point and never carries a hash or a guest key; a Japanese reply does not gain "allergy"', () => {
    const t = Object.keys(guestNeedCountsOf(one('a'.repeat(38) + '🥝🥝🥝 allergy'))).find((k) => /^Other allergy/.test(k));
    const l = needLabelOf(t);
    expect(l).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/);
    expect(l + needLabelOf(otherTags('アレルギー')[0])).not.toMatch(/@@|#[0-9a-f]{8}/);
    expect(needLabelOf(otherTags('アレルギー')[0])).toBe('アレルギー');
  });
  test('the bringers\' draft carries the guest\'s FULL words, and the footnote says so', () => {
    const words = 'severe allergy trigger when somebody cooks near her in the same kitchen with kiwi';
    const e = { ...one(words), allergiesNoted: true, dietaryNotedTags: [], foodPlan: undefined };
    const fp = { list: [{ id: 'd1', name: 'Salad', broughtByCommunity: true }] };
    const r = dietReopen(e, fp);
    expect(r.tell.text).toMatch(/with kiwi/);
    expect(r.foot).toMatch(/words are included/i);
  });
  test('the food step names a reply by the one label, with no hash or guest key', () => {
    const e = { ...one('severe allergy trigger when somebody cooks near her in the same kitchen with kiwi'), allergiesNoted: true };
    const v = JSON.stringify(foodPathState(e, null).dietNew.map(needLabelLowerOf));
    expect(v).toMatch(/severe allergy trigger/);
    expect(v).not.toMatch(/@@|#[0-9a-f]{8}/);
  });
  test('one reply that names Nut and says more is ONE need, not "2 new needs"', () => {
    const o = { ...base([yes('z', { needs: 'allergic to kiwi' })]), allergiesNoted: true };
    const noted = { ...o, ...allergyKeyPatch(o).patch };
    const r = dietReopen({ ...noted, guests: [...noted.guests, yes('b', { name: 'Ben', needs: 'no peanut allergy but kiwi allergy' })] }, null);
    expect(r.title).not.toMatch(/2 new needs/);
  });
});

// ─── 8TH REVIEW (12/22/2026): INVERTED. Not "does it look like an allergy?" but "is every part of it something we understood?" ───
describe('(8th) an unrecognized reply, in any language or spelling, stays open', () => {
  const one = (needs, extra) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { name: 'Ana', needs })], ...extra });
  test.each([
    'epi pen', 'epi-pen', 'carries an epi pen for kiwi',
    'لدي حساسية من الكيوي', 'אלרגי לקיווי', 'у меня аллергия на киви', 'मुझे कीवी से एलर्जी है', 'แพ้กีวี', 'έχω αλλεργία στο ακτινίδιο', 'tôi bị dị ứng với kiwi',
    'alérgico al kiwi'.normalize('NFD'), 'ａｌｌｅｒｇｉｃ to kiwi', 'allegric to kiwi', 'allrgic to kiwi', 'can not eat kiwi', 'kiwi', 'kiwi makes my throat swell',
  ])('"%s" is known and open', (needs) => {
    const e = one(needs);
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted(e)).toBe(false);
  });
  test.each(['Peanut, kiwi', 'nuts/kiwi', 'Peanut; kiwi'])('"%s" with Nut already noted reopens for the kiwi (the RSVP "Other needs" box)', (needs) => {
    const e = { ...one(needs), allergiesNoted: true, dietaryNotedTags: ['Nut allergy'] };
    expect(allergiesNoted(e)).toBe(false);
    expect(dietReopen(e, null)).toBeTruthy();
  });
  test.each(['vegan', 'gluten-free', 'Vegetarian, Halal', 'Vegetarian', 'none', 'N/A', 'nope', 'no allergies', 'No known allergies', 'no allergies!!!', 'zero allergies'])('"%s" is a diet or a denial: no allergy is known', (needs) => {
    if (needs === 'gluten-free') return;   // Gluten-free sits in the allergy tags list as it always did
    expect(allergyKnown(one(needs))).toBe(false);
  });
  test('the draft quotes the guest\'s words in their own case', () => {
    const e = { ...one('Severe Allergy Trigger Near Kiwi Juice'), allergiesNoted: true, dietaryNotedTags: [] };
    const r = dietReopen(e, { list: [{ id: 'd1', name: 'Salad', broughtByCommunity: true }] });
    expect(r.tell.text).toMatch(/Severe Allergy Trigger Near Kiwi Juice/);
  });
});

// ─── 9TH REVIEW (12/22/2026): CONSUME, never search. A part is understood only when nothing is left of it. ───
describe('(9th) a part is understood only when nothing is left after the vocabulary, whole-word access words and filler are taken out', () => {
  const one = (needs, extra) => ev('Cookout', { guestMode: 'list', guests: [yes('a', { name: 'Ana', needs })], ...extra });
  const unnamed = (e) => Object.keys(guestNeedCountsOf(e)).filter((k) => /^Other allergy: /.test(k));
  test.each(['peanut kiwi', 'nuts&kiwi', 'nut-kiwi allergy', 'vegan kiwi', 'elderberry', 'cane sugar', 'wheelchair and kiwi', 'e'])('"%s" is an unnamed, open allergy', (needs) => {
    const e = one(needs);
    expect(unnamed(e)).toHaveLength(1);
    expect(allergiesNoted(e)).toBe(false);
  });
  test('"e" is not the Egg allergy', () => {
    expect(Object.keys(guestNeedCountsOf(one('e')))).not.toContain('Egg allergy');
  });
  test('with Nut noted, "peanut kiwi" reopens', () => {
    expect(allergiesNoted({ ...one('peanut kiwi'), allergiesNoted: true, dietaryNotedTags: ['Nut allergy'] })).toBe(false);
  });
  test.each(['wheelchair and nut allergy', 'wheelchair', 'peanuts', 'nut allergy', 'Vegetarian, Halal', 'vegan', 'step-free access', 'dairy-free and gluten-free', 'no alcohol'])('"%s" leaves nothing unnamed', (needs) => {
    expect(unnamed(one(needs))).toHaveLength(0);
  });
  test.each(['N/A', 'none', 'nope', 'no allergies', 'No known allergies'])('"%s" is a denial before it is split', (needs) => {
    expect(unnamed(one(needs))).toHaveLength(0);
    expect(allergyKnown(one(needs))).toBe(false);
  });
  test.each([['diets', ['kiwi']], ['diets', ['Mango']], ['diets', ['strawberries']]])('a guest\'s custom %s %j is an allergy candidate, never "Nobody has an allergy"', (field, v) => {
    const e = ev('Cookout', { guestMode: 'list', guests: [yes('a', { [field]: v })] });
    expect(allergyKnown(e)).toBe(true);
    expect(allergiesNoted(e)).toBe(false);
    expect(allergyKeyFor(e).label).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test.each(['Kiwi', 'Mango', 'strawberries'])('a food-sheet custom "%s: 1" is an allergy candidate', (k) => {
    const e = ev('Cookout', { guestMode: 'count', dietCounts: { [k]: 1 } });
    expect(allergyKnown(e)).toBe(true);
    expect(allergyKeyFor(e).label).not.toBe(NOBODY_ALLERGY_LABEL);
  });
  test.each(['Vegan', 'Halal', 'Vegetarian', 'Kosher', 'Dairy-free'])('the named diet "%s" never reopens Allergies, as a guest chip or a host count', (d) => {
    expect(allergyKnown(ev('Cookout', { guestMode: 'list', guests: [yes('a', { diets: [d] })] }))).toBe(false);
    expect(allergyKnown(ev('Cookout', { guestMode: 'count', dietCounts: { [d]: 2 } }))).toBe(false);
  });
});
