// ─── SHIVA AND THE ONE-YEAR MEMORIAL DINNER (audit 2.1; owner, 1/1/2027) ────
// The words are handoff/2026-12-28/MEMORIAL-plan-wording.md in the workspace repo.
// Draft: a reader who keeps each day has not read them (skill 12, gate 9).
import { useFrozenClock } from '../../testUtils/frozenClock';
import { parseSmartEventText, unusedClauses, HOST_TYPES } from '../smartParseEvent';
import { eventFromSentence, storedStep } from '../eventFromSentence';
import { playbookChecklist, getPlaybook, choiceShown, playbookRisks, playbookFoodPlan, playbookDecisionBoard, playbookRunOfShow } from '../playbooks';
import { taskDueInDays, taskDueLabel, taskIsOverdue } from '../taskLead';
import { checklistPhases } from '../checklistPhases';
import { calendarItems } from '../planCalendar';
import { MOURNING_PLANS } from '../__fixtures__/mourningPlans';
import { stepHead } from '../playbooks/hostSteps';
import { playbookDuringCues, playbookTypicalGuests, playbookGuestBand } from '../playbooks';
import { typicalDurationHours, proposeStartTime } from '../startTime';
import { draftDietaryNote } from '../doItForMe';
import { showsReplyTracking } from '../guestMode';
import { afterPathState, AFTER_PART } from '../afterPart';
import { momentsForType } from '../momentLibrary';
import { deriveEventPhaseProgress } from '../phaseProgress';
import { searchOccasions } from '../occasionSearch';
import { isSolemnEvent } from '../solemn';

useFrozenClock('2027-01-04T12:00:00.000Z'); // a Monday
const NOW = new Date('2027-01-04T12:00:00');
const said = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text, { now: NOW }), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
const plan = (type, more) => ({ id: 'p', type, date: '2027-01-04', createdAt: '2027-01-01T12:00:00', ...more });
const rows = (ev) => playbookChecklist(ev, NOW);
const step = (ev, id) => rows(ev).find((r) => r.id === `pbt-${ev.id}-${id}`);
const words = (ev) => rows(ev).map((r) => [r.task, r.detail].filter(Boolean).join(' — ')).join('\n');

describe('which plan her sentence gets', () => {
  test.each([
    ['Shiva for my father', 'Shiva'], ['One year memorial dinner for my son', 'Memorial dinner'], ['Yahrzeit for my mother', 'Memorial dinner'],
    ['First anniversary of my dad’s passing, dinner', 'Memorial dinner'], ['Funeral for my dad', 'Repast'], ['Repast for Grandma Rose', 'Repast'], ['Memorial for Dad', 'Repast'],
  ])('%s → %s', (text, type) => {
    const ev = said(text);
    expect(ev.type).toBe(type);
    expect(isSolemnEvent(ev)).toBe(true);
  });
  test('the picker offers both, and the search finds them', () => {
    expect(HOST_TYPES).toEqual(expect.arrayContaining(['Shiva', 'Memorial dinner']));
    expect(searchOccasions('shiva', HOST_TYPES)).toEqual(['Shiva']);
    expect(searchOccasions('yahrzeit', HOST_TYPES)).toEqual(['Memorial dinner']);
  });
});

describe('no party items come with either plan', () => {
  test.each(['Shiva', 'Memorial dinner'])('%s has no purchases, vendors, rentals or price range', (type) => {
    const pb = getPlaybook(type);
    expect([pb.purchases, pb.vendors, pb.rentalsGap]).toEqual([[], [], []]);
    expect(pb.meta.perGuestCost).toBeUndefined();
    expect(words(plan(type))).not.toMatch(/\bbar\b|\btoast|music|thank[- ]you|party|\$/i);
  });
});

describe.each(['Shiva', 'Memorial dinner'])('%s, on the other screens', (type) => {
  const ev = plan(type, { date: '2027-03-01', guestCount: 20, dietCounts: { Vegan: 2 } });
  test('no dish or price of ours, even with a vegan guest', () => {
    expect(((playbookFoodPlan(ev) || {}).list || [])).toEqual([]);
  });
  test('no party risk', () => {
    const said = ((playbookRisks(ev) || { items: [] }).items).map((r) => r.trigger).join('\n');
    expect(said).not.toMatch(/ice or drinks|walk into|end of the night|headcount/i);
  });
  test('the three questions are asked, with nothing proposed', () => {
    const board = playbookDecisionBoard(ev, NOW);
    const asked = [...board.open, ...(board.deferred || [])].filter((d) => getPlaybook(type).decisions.some((x) => x.id === d.id));
    expect(asked.length).toBe(3);
    expect(asked.map((d) => d.recommended || d.proposal || null).filter(Boolean)).toEqual([]);
  });
});

test('the memorial day: the table is set before dinner, and leftovers are put away within two hours', () => {
  const day = playbookRunOfShow(plan('Memorial dinner', { startTime: '18:00' }));
  const at = (re) => (day.find((r) => re.test(r.segment)) || {}).time;
  expect([at(/^Set the table/), at(/^Have dinner/)]).toEqual(['17:30', '18:00']);
  const away = getPlaybook('Memorial dinner').tasks.find((t) => t.id === 't_food_away');
  expect(away.when).toBe('T0 +2:00');
});

describe('the words follow who she named', () => {
  test('a relation word reads as hers', () => {
    expect(words(plan('Shiva', { honoree: 'Father' }))).toContain('Your father’s home, yours, or another.');
    const son = words(plan('Memorial dinner', { honoree: 'Son' }));
    expect(son).toContain('Talk with the people closest to him');
    expect(son).toContain('Include his brothers and sisters, if he had any.');
    expect(words(plan('Memorial dinner', { honoree: 'Mom' }))).toContain('Say her name.');
  });
  test('no pronoun is guessed from a name', () => {
    for (const honoree of ['Marcus', 'Cousin', '']) {
      const w = words(plan('Memorial dinner', { honoree }));
      expect(w).toContain('Say their name.');
      expect(w).not.toMatch(/\b(?:him|his|he|her|she)\b|[{}]/i);
    }
    expect(words(plan('Shiva', { honoree: 'Rosa' }))).toContain('Rosa’s home, yours, or another.');
    expect(words(plan('Shiva'))).toContain('Their home, yours, or another.');
  });
  test('“yahrzeit” is said only when she said it', () => {
    expect(words(plan('Memorial dinner', { name: 'Mother’s Yahrzeit' }))).toContain('A yahrzeit follows the Hebrew calendar and begins the evening before. Your rabbi can confirm the date.');
    expect(words(plan('Memorial dinner', { name: 'Son’s One Year Memorial Dinner' }))).not.toMatch(/yahrzeit|rabbi/i);
  });
});

describe('shiva timing', () => {
  test('on the first day the early steps read today, never late', () => {
    const ev = plan('Shiva');
    const early = rows(ev).filter((r) => r.leadDays < 0);
    expect(early.length).toBe(6);
    for (const r of early.map(storedStep)) {
      expect([taskDueLabel(r, ev, NOW), taskIsOverdue(r, ev, NOW)]).toEqual(['today', false]);
    }
  });
  test('the last day is never worked out: its steps wait for her date', () => {
    expect(step(plan('Shiva'), 't_sh_last')).toBeUndefined();
    expect(step(plan('Shiva'), 't_sh_return')).toBeUndefined();
    const ev = plan('Shiva', { endDate: '2027-01-10' });
    expect(taskDueInDays(storedStep(step(ev, 't_sh_last')), ev, NOW)).toBe(6);
    expect(taskDueInDays(storedStep(step(ev, 't_sh_return')), ev, NOW)).toBe(8);
    const phases = checklistPhases(ev, rows(ev).map((t, i) => ({ t, i })), NOW);
    expect(phases.find((p) => p.rows.some((r) => r.t.id.endsWith('t_sh_last'))).label).toBe('On the day · Sun, Jan 10');
  });
  test('Shabbat shows only after she says yes, on the Friday inside the days', () => {
    expect(step(plan('Shiva'), 't_sh_pause')).toBeUndefined();
    expect(step(plan('Shiva', { foodChoices: { shabbat: 'Not sure' } }), 't_sh_pause')).toBeUndefined();
    const yes = { foodChoices: { shabbat: 'Yes' } };
    const ev = plan('Shiva', yes);
    expect(taskDueInDays(storedStep(step(ev, 't_sh_pause')), ev, NOW)).toBe(4);
    expect(step(plan('Shiva', { ...yes, endDate: '2027-01-07' }), 't_sh_pause')).toBeUndefined();
  });
});

test('on the first day of shiva no call and nothing on the calendar reads late', () => {
  const ev = plan('Shiva', { guests: [{ id: 'g', name: 'A', rsvp: 'yes' }] });
  ev.timeline = rows(ev).map(storedStep);
  const calls = playbookDecisionBoard(ev, NOW).open;
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.filter((d) => d.status === 'overdue' || d.daysOut < 0)).toEqual([]);
  const items = calendarItems(ev, NOW).items || calendarItems(ev, NOW);
  expect(items.filter((i) => i.overdue)).toEqual([]);
  expect(items.find((i) => i.id === 'send-thanks')).toBeUndefined();
});

describe('memorial dinner food steps', () => {
  const at = (foodChoices) => rows(plan('Memorial dinner', { date: '2027-03-01', foodChoices })).map((r) => r.id.split('-').pop());
  test('wait until she says where and who cooks', () => {
    expect(at({})).not.toEqual(expect.arrayContaining(['t_md_food']));
    expect(at({})).not.toContain('t_md_shop');
    expect(at({ place: 'At home' })).toContain('t_md_food');
    expect(at({ place: 'At home' })).not.toContain('t_md_shop');
    expect(at({ place: 'At home', cook: 'I am' })).toContain('t_md_shop');
  });
  test('shopping is hidden when a restaurant or others provide it', () => {
    expect(at({ place: 'A restaurant', cook: 'I am' })).not.toContain('t_md_shop');
    expect(at({ place: 'At home', cook: 'Others are bringing dishes' })).not.toContain('t_md_shop');
  });
  test('the last step is never late', () => {
    const ev = plan('Memorial dinner', { date: '2026-12-20' });
    expect(taskIsOverdue(storedStep(step(ev, 't_md_keep')), ev, NOW)).toBe(false);
  });
});

test('an answered-only gate is not satisfied by a default', () => {
  expect(choiceShown(plan('Shiva'), { id: 'shabbat', in: ['Yes'], answered: true })).toBe(false);
});

// ─── THE REVIEW'S FIX LIST (REVIEW-w3-21.md, 1/1/2027) ───────────────────────
const NOON = new Date('2027-01-05T12:00:00');
const answered = (type, foodChoices, more) => plan(type, { date: '2027-03-01', foodChoices, ...more });

test('the exemption list holds only the two mourning plans, each with a reason', () => {
  expect(Object.keys(MOURNING_PLANS).sort()).toEqual(['Memorial dinner', 'Shiva']);
  Object.values(MOURNING_PLANS).forEach((why) => expect(why.length).toBeGreaterThan(20));
});

test('Shiva holds the food duty all day, with both time limits and the source', () => {
  const cue = playbookDuringCues(plan('Shiva')).map((c) => c.segment).join('\n');
  expect(cue).toMatch(/within 2 hours, or 1 hour above 90°F/);
  expect(getPlaybook('Shiva').schedules.program.find((r) => r.when === 'during').sources).toContain('fsis-danger-zone');
  expect(words(plan('Shiva'))).toMatch(/put food back in the refrigerator within 2 hours, or 1 hour above 90°F/);
});

test('the memorial leftovers step is the shared put-away step', () => {
  expect(words(answered('Memorial dinner', {}))).toMatch(/Put the food away within 2 hours \(1 hour above 90°F\)/);
});

test.each(['Shiva', 'Memorial dinner'])('%s shows the food temperature and allergy risks', (type) => {
  const said = ((playbookRisks(plan(type, { date: '2027-03-01' })) || { items: [] }).items).map((r) => `${r.trigger} ${r.mitigation}`).join('\n');
  expect(said).toMatch(/1 hour above 90°F/);
  expect(said).toMatch(/allerg/i);
  expect(said).toMatch(/epinephrine/);
});

test('Shiva’s allergy line talks of the meal list, not replies or a menu', () => {
  const said = playbookRisks(plan('Shiva', { date: '2027-03-01' })).items.filter((r) => /allerg/i.test(r.trigger));
  expect(said).toHaveLength(1);
  expect(said[0].mitigation).toMatch(/^Ask about food allergies, and tell the person keeping the meal list\./);
  expect(`${said[0].trigger} ${said[0].mitigation}`).not.toMatch(/reply|menu/i);
});

test.each(['Shiva', 'Memorial dinner'])('%s shows no count, length or "Most" claim she did not give', (type) => {
  const ev = plan(type, { date: '2027-03-01' });
  expect(playbookTypicalGuests(type)).toBeNull();
  expect(playbookGuestBand(type)).toBeNull();
  expect(typicalDurationHours(ev)).toBeNull();
  expect(getPlaybook(type).meta).toEqual({ leadTimeDays: type === 'Shiva' ? 1 : 28 });
  expect(JSON.stringify(proposeStartTime(ev) || {})).not.toMatch(/\bmost\b/i);
});

test.each(['Group Trip', 'Couples Trip'])('%s still gets its vegetarian main', (type) => {
  const list = playbookFoodPlan({ id: 't', type, date: '2027-06-12', guestCount: 8, dietCounts: { Vegan: 2 } }).list;
  expect(list.map((i) => i.id)).toContain('diet-veg');
});

describe('each question changes what she reads', () => {
  const sh = (a) => words(answered('Shiva', a, { endDate: '2027-03-07' }));
  test('kosher: No drops the kosher words', () => {
    expect(sh({})).toMatch(/kosher/);
    expect(sh({ kosher: 'Yes' })).toMatch(/kosher/);
    expect(sh({ kosher: 'No' })).not.toMatch(/kosher/i);
  });
  test('kosher: the note for the food says it', () => {
    expect(draftDietaryNote(answered('Shiva', { kosher: 'Yes' })).body).toMatch(/Kosher/);
    expect(draftDietaryNote(answered('Shiva', { kosher: 'Yes' })).body).not.toMatch(/No special dietary needs/);
    expect(draftDietaryNote(answered('Shiva', { kosher: 'Some guests do' })).body).toMatch(/Kosher for some guests/);
  });
  test('prayers: No drops the prayer words', () => {
    expect(sh({})).toMatch(/prayer books/);
    expect(sh({ prayers: 'No' })).not.toMatch(/prayer/i);
  });
  test('prayer: No hides the memorial’s prayer step; skipped keeps it', () => {
    expect(step(answered('Memorial dinner', {}), 't_md_service').detail).toMatch(/faith community/);
    expect(step(answered('Memorial dinner', { prayer: 'No' }), 't_md_service')).toBeUndefined();
  });
  test('cook: "I am" is enough for the shopping step, unless a restaurant', () => {
    expect(step(answered('Memorial dinner', { cook: 'I am' }), 't_md_shop')).toBeDefined();
    expect(step(answered('Memorial dinner', { cook: 'I am', place: 'A restaurant' }), 't_md_shop')).toBeUndefined();
  });
  test('a named restaurant answers where she will eat', () => {
    const ev = answered('Memorial dinner', {}, { venue: 'Coyote Grill', venueKind: 'venue' });
    const board = playbookDecisionBoard(ev, NOW);
    expect([...board.open, ...(board.deferred || [])].map((d) => d.id)).not.toContain('place');
    // The restaurant's own rows take over (the place rule): no shopping of hers, and the table is theirs.
    expect(choiceShown(ev, { id: 'place', in: ['A restaurant'], answered: true })).toBe(true);
    expect(step(ev, 'pl_menu') || rows(ev).find((r) => /pl_menu$/.test(r.id))).toBeDefined();
    expect(step(ev, 't_md_shop')).toBeUndefined();
  });
});

test('the candle words speak of a candle only', () => {
  expect(words(plan('Shiva'))).toMatch(/If a candle burns day and night, keep it in a glass holder/);
  expect(words(plan('Memorial dinner', { date: '2027-03-01' }))).toMatch(/If you light a candle, keep it 12 inches/);
});

test('"Say it is one year" is for the first year only', () => {
  expect(words(plan('Memorial dinner', { date: '2027-03-01' }))).toMatch(/Say it is one year, and what/);
  const later = words(plan('Memorial dinner', { date: '2027-03-01', name: 'Mom’s Yahrzeit' }));
  expect(later).not.toMatch(/it is one year/);
  expect(later).toMatch(/Say what the evening will be/);
});

test('the house is ready before people come, and each evening of shiva looks at tomorrow', () => {
  const ev = plan('Shiva', { startTime: '15:00', endDate: '2027-01-10' });
  expect(getPlaybook('Shiva').tasks.find((t) => t.id === 't_sh_ready').when).toBe('T0 -0:30');
  const evenings = rows(ev).filter((r) => /^Look over tomorrow/.test(r.task));
  expect(evenings.map((r) => r.leadDays)).toEqual([0, 1, 2, 3, 4, 5]);
  expect(new Set(evenings.map((r) => r.id)).size).toBe(6);
});

test('each step is a short title with its words under it, and a saved one keeps them', () => {
  for (const type of ['Shiva', 'Memorial dinner']) {
    for (const r of rows(plan(type, { date: '2027-03-01' })).filter((x) => /^pbt-p-t_(sh|md)_/.test(x.id))) {
      expect([r.id, r.task.length <= 60, !!r.detail, storedStep(r).detail === r.detail]).toEqual([r.id, true, true, true]);
    }
  }
});

test('Shiva offers no reply chase and neither plan offers thank-yous', () => {
  const guests = [{ id: 'g', name: 'A', rsvp: 'Yes' }, { id: 'h', name: 'B', rsvp: '' }];
  expect(showsReplyTracking({ type: 'Shiva', guestMode: 'list', guests })).toBe(false);
  expect(showsReplyTracking({ type: 'Memorial dinner', guestMode: 'list', guests })).toBe(true);
  for (const type of ['Shiva', 'Memorial dinner']) {
    const ev = plan(type, { date: '2027-01-01', guestMode: 'list', guests });
    const s = afterPathState(ev, { isPast: true });
    expect(AFTER_PART.steps.filter((st) => !st.when || st.when(s)).map((st) => st.k)).not.toContain('thanks');
    expect((deriveEventPhaseProgress(ev).items || []).map((i) => i.id)).not.toContain('thankyous');
    const cal = calendarItems(ev, NOON).items || calendarItems(ev, NOON);
    expect(cal.map((i) => i.id)).not.toContain('send-thanks');
  }
});

test('no group photo is suggested; the memorial keeps the memories', () => {
  expect(momentsForType('Shiva')).toEqual([]);
  expect(momentsForType('Memorial dinner').map((m) => m.id)).toEqual(['memories']);
});

test('the trip’s visitors bureau and welcome bags stay off a day of mourning', () => {
  const ev = plan('Memorial dinner', { date: '2027-06-12', isDestination: true, endDate: '2027-06-14', venue: 'Rental house', venueCity: 'Santa Fe', venueState: 'NM' });
  expect(rows(ev).map((r) => r.id).filter((id) => /dest_t_(cvb|welcome)/.test(id))).toEqual([]);
});

test.each(['at a hotel in Denver, CO', 'at a restaurant in Denver, CO'])('a place she said and we did not keep is listed: %s', (where) => {
  for (const what of ['Memorial dinner', 'Dinner party']) {
    const out = parseSmartEventText(`${what} ${where} on June 12 2027, 12 people`);
    expect([what, !!out.venue || unusedClauses(`${what} ${where} on June 12 2027, 12 people`, { now: NOW }).join(' ').toLowerCase().includes(where.split(' in ')[0].replace(/^at /, ''))]).toEqual([what, true]);
  }
});

test('the one-letter-short "Memoial dinner" is still the memorial', () => {
  expect(parseSmartEventText('Memoial dinner party in Austin Texas on June 14 2027, 30 people').type).toBe('Memorial dinner');
});

test('the words under a title reach the opened step and the up-next card', () => {
  const ready = step(plan('Shiva'), 't_sh_ready');
  expect(stepHead(ready)).toEqual({ head: ready.task, under: ready.detail });
  // A place step already says its sentence in the row, so it is not said twice.
  expect(stepHead({ id: 'pbt-p-pl_access', task: 'Ask when you can get in — And when.', detail: 'And when.' }).under).toBe('');
  const shell = require('fs').readFileSync(require('path').join(__dirname, '../../../hostv2/src/HostShellV2.jsx'), 'utf8');
  expect(shell).toMatch(/data-step-detail/);
});
