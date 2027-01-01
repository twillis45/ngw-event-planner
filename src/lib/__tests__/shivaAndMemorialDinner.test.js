// ─── SHIVA AND THE ONE-YEAR MEMORIAL DINNER (audit 2.1; owner, 1/1/2027) ────
// The words are handoff/2026-12-28/MEMORIAL-plan-wording.md in the workspace repo.
// Draft: a reader who keeps each day has not read them (skill 12, gate 9).
import { useFrozenClock } from '../../testUtils/frozenClock';
import { parseSmartEventText, HOST_TYPES } from '../smartParseEvent';
import { eventFromSentence, storedStep } from '../eventFromSentence';
import { playbookChecklist, getPlaybook, choiceShown, playbookRisks, playbookFoodPlan, playbookDecisionBoard, playbookRunOfShow } from '../playbooks';
import { taskDueInDays, taskDueLabel, taskIsOverdue } from '../taskLead';
import { checklistPhases } from '../checklistPhases';
import { calendarItems } from '../planCalendar';
import { searchOccasions } from '../occasionSearch';
import { isSolemnEvent } from '../solemn';

useFrozenClock('2027-01-04T12:00:00.000Z'); // a Monday
const NOW = new Date('2027-01-04T12:00:00');
const said = (text) => eventFromSentence({ text, parsed: parseSmartEventText(text, { now: NOW }), said: {}, id: 'e', rsvpCode: 'r', now: NOW });
const plan = (type, more) => ({ id: 'p', type, date: '2027-01-04', createdAt: '2027-01-01T12:00:00', ...more });
const rows = (ev) => playbookChecklist(ev, NOW);
const step = (ev, id) => rows(ev).find((r) => r.id === `pbt-${ev.id}-${id}`);
const words = (ev) => rows(ev).map((r) => r.task).join('\n');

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
    expect(step(plan('Shiva'), 't_sh_shabbat')).toBeUndefined();
    expect(step(plan('Shiva', { foodChoices: { shabbat: 'Not sure' } }), 't_sh_shabbat')).toBeUndefined();
    const yes = { foodChoices: { shabbat: 'Yes' } };
    const ev = plan('Shiva', yes);
    expect(taskDueInDays(storedStep(step(ev, 't_sh_shabbat')), ev, NOW)).toBe(4);
    expect(step(plan('Shiva', { ...yes, endDate: '2027-01-07' }), 't_sh_shabbat')).toBeUndefined();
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
    expect(at({ where: 'At home' })).toContain('t_md_food');
    expect(at({ where: 'At home' })).not.toContain('t_md_shop');
    expect(at({ where: 'At home', cook: 'I am' })).toContain('t_md_shop');
  });
  test('shopping is hidden when a restaurant or others provide it', () => {
    expect(at({ where: 'A restaurant', cook: 'I am' })).not.toContain('t_md_shop');
    expect(at({ where: 'At home', cook: 'Others are bringing dishes' })).not.toContain('t_md_shop');
  });
  test('the last step is never late', () => {
    const ev = plan('Memorial dinner', { date: '2026-12-20' });
    expect(taskIsOverdue(storedStep(step(ev, 't_md_keep')), ev, NOW)).toBe(false);
  });
});

test('an answered-only gate is not satisfied by a default', () => {
  expect(choiceShown(plan('Shiva'), { id: 'shabbat', in: ['Yes'], answered: true })).toBe(false);
});
