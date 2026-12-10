// ROUND 2 (canvas WM4, 12/10/2026): the welcome on a Run it again copy says only what the original recorded.
import { roundTwoFacts, comesWithYou, roundTwoLine, roundTwoTitle, roundTwoWelcomeOpen, roundTwoNoteOpen, lastHeadcount, lastFoodSpend } from '../roundTwo';
import { duplicateEvent } from '../duplicateEvent';

const money = (n) => '$' + n.toFixed(2);
const guest = (id, name, extra) => ({ id, name, rsvp: 'Yes', ...extra });
const original = (extra) => ({
  id: 'ev-1', name: 'Winter Cookout', lessons: '  Ribs ran out by 4. Buy more.  ',
  guests: [guest('a', 'Ana'), guest('b', 'Ben', { plusOne: 'Cy' }), guest('c', 'Cal', { rsvp: 'No' }), guest('d', 'Di', { rsvp: 'Maybe' })],
  foodReceipts: [{ id: 'r1', total: 400, notForParty: 25.7, lineIds: ['x'] }],
  foodOwner: { ribs: 'Jordan' }, foodChoices: { mains: 'ribs' },
  ...extra,
});

describe('the headcount is the original’s own', () => {
  it('prefers the final number the host typed on After', () => {
    const profile = { hostIntelligence: { domains: { attendance: { observations: [{ eventId: 'ev-1', estimate: 4, actual: 11 }] } } } };
    expect(lastHeadcount(original(), profile)).toBe(11);
  });
  it('ignores another plan’s typed number', () => {
    const profile = { hostIntelligence: { domains: { attendance: { observations: [{ eventId: 'other', actual: 99 }] } } } };
    expect(lastHeadcount(original(), profile)).toBe(3);
  });
  it('otherwise counts the Yes replies and the people they brought, never No or Maybe', () => {
    expect(lastHeadcount(original(), null)).toBe(3);
  });
  it('is null (the line leaves out) with no typed number and no Yes', () => {
    expect(lastHeadcount(original({ guests: [guest('c', 'Cal', { rsvp: 'No' })] }), null)).toBeNull();
    expect(lastHeadcount({ id: 'x' }, null)).toBeNull();
  });
  it('a typed zero is a real zero, not missing', () => {
    const profile = { hostIntelligence: { domains: { attendance: { observations: [{ eventId: 'ev-1', actual: 0 }] } } } };
    expect(lastHeadcount(original(), profile)).toBe(0);
  });
});

describe('food spend is what the receipts say, never an estimate', () => {
  it('is the saved receipts less what was not for the party, to the cent', () => {
    expect(lastFoodSpend(original())).toBe(374.3);
  });
  it('is null with no saved receipt', () => {
    expect(lastFoodSpend(original({ foodReceipts: undefined }))).toBeNull();
    expect(lastFoodSpend(original({ foodGot: { a: true } }) && { id: 'z', foodGot: { a: true } })).toBeNull();
  });
});

describe('the facts and the line', () => {
  it('freeze the original’s name, figures and trimmed lesson', () => {
    const f = roundTwoFacts(original(), null);
    expect(f).toMatchObject({ fromId: 'ev-1', fromName: 'Winter Cookout', headcount: 3, foodSpent: 374.3, lesson: 'Ribs ran out by 4. Buy more.', welcomed: false });
  });
  it('says both figures when both exist', () => {
    expect(roundTwoLine({ headcount: 8, foodSpent: 374.3 }, money)).toBe('Last time 8 came, food was $374.30. Your plan comes with you.');
  });
  it('leaves a missing figure out, and the whole clause when both are missing', () => {
    expect(roundTwoLine({ headcount: 8, foodSpent: null }, money)).toBe('Last time 8 came. Your plan comes with you.');
    expect(roundTwoLine({ headcount: null, foodSpent: 10 }, money)).toBe('Last time food was $10.00. Your plan comes with you.');
    expect(roundTwoLine({ headcount: null, foodSpent: null }, money)).toBe('Your plan comes with you.');
  });
  it('titles the copy by its own name', () => {
    expect(roundTwoTitle({ name: 'Winter Cookout' })).toBe('Winter Cookout, round 2.');
  });
  it('no lesson, no note', () => {
    expect(roundTwoFacts(original({ lessons: '  ' }), null).lesson).toBeNull();
  });
});

describe('Comes with you lists only what the copy really holds', () => {
  const copy = (src) => duplicateEvent(src, { id: 'ev-2', now: '2026-12-10T00:00:00Z' });
  it('the menu and who brought what, the helpers, the guest list', () => {
    const lines = comesWithYou(copy(original()));
    expect(lines.map((l) => l.id)).toEqual(expect.arrayContaining(['menu', 'guests']));
    expect(lines.find((l) => l.id === 'menu').text).toBe('The menu and who brought what');
    expect(lines.find((l) => l.id === 'guests').text).toBe('The guest list, with last time’s replies cleared');
  });
  it('the guest list line is true: the copy’s replies really are cleared', () => {
    const c = copy(original());
    expect(c.guests.every((g) => g.rsvp === undefined)).toBe(true);
  });
  it('says only "The menu" when nobody was assigned a dish', () => {
    const lines = comesWithYou(copy(original({ foodOwner: undefined })));
    expect(lines.find((l) => l.id === 'menu').text).toBe('The menu');
  });
  it('lists nothing for an empty plan', () => {
    expect(comesWithYou(copy({ id: 'e', name: 'Empty' }))).toEqual([]);
    expect(comesWithYou(null)).toEqual([]);
  });
});

describe('helpers read from the one helper record', () => {
  const copy = (src) => duplicateEvent(src, { id: 'ev-2', now: '2026-12-10T00:00:00Z' });
  const helperEv = (extra) => original({ foodOwner: undefined, timeline: [
    { id: 't1', task: 'Run the grill', owner: 'Jordan' },
    { id: 't2', task: 'Bring the ice', owner: 'Rae' },
    { id: 't3', task: 'Set up the tables', owner: 'Rae' },
  ], ...extra });
  it('names each helper with what they hold, in the task’s own words', () => {
    const line = comesWithYou(copy(helperEv())).find((l) => l.id === 'helpers').text;
    expect(line).toBe('Your helpers: Jordan: Run the grill; Rae: Bring the ice and 1 more');
  });
  it('a retired task holds nothing, so no helper line', () => {
    const e = helperEv({ timeline: [{ id: 't1', task: 'Run the grill', owner: 'Jordan', retired: true }] });
    expect(comesWithYou(copy(e)).some((l) => l.id === 'helpers')).toBe(false);
  });
  it('no helper line when nobody holds anything', () => {
    expect(comesWithYou(copy(original({ foodOwner: undefined }))).some((l) => l.id === 'helpers')).toBe(false);
  });
});

describe('the welcome and the note open once', () => {
  it('the welcome shows on a fresh copy and not after it is put away or on a normal plan', () => {
    expect(roundTwoWelcomeOpen({ roundTwo: { welcomed: false } })).toBe(true);
    expect(roundTwoWelcomeOpen({ roundTwo: { welcomed: true } })).toBe(false);
    expect(roundTwoWelcomeOpen({})).toBe(false);
  });
  it('the note needs a lesson and stays until put away', () => {
    expect(roundTwoNoteOpen({ roundTwo: { lesson: 'x', lessonSeen: false } })).toBe(true);
    expect(roundTwoNoteOpen({ roundTwo: { lesson: 'x', lessonSeen: true } })).toBe(false);
    expect(roundTwoNoteOpen({ roundTwo: { lesson: null } })).toBe(false);
  });
});
