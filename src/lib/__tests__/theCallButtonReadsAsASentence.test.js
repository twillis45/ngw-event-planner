// ─── THE CALL BUTTON READS AS A SENTENCE FOR EVERY OPTION (owner review, 12/10/2026) ─
// A Couples Trip's pinned Calls button read "Go with decide the budget together
// first": the label was "Go with " + the option, grammatical only for a noun phrase.
// goWithLabel is the one builder (the shell's lit pick, the Calls page action and the
// Food approach question all call it). This pins each shape, then walks EVERY option of
// EVERY playbook decision (and the destination decisions) so none reads wrong.
import { ALL_PLAYBOOKS, destinationDecisionsFor } from '../playbooks';
import { goWithLabel, CALL_LABEL_MAX } from '../partPaths';

describe('a verb phrase is the act itself', () => {
  test.each([
    ['Decide the budget together first', 'Decide the budget together first'],
    ['Order a cake', 'Order a cake'],
    ['Have it catered', 'Have it catered'],
    ['Open a new relationship', 'Open a new relationship'],
    ['Skip / candids only', 'Skip / candids only'],
    ['Car service / rideshare', 'Go with car service'],
  ])('%s', (opt, label) => expect(goWithLabel(opt)).toBe(label));
});
// "Hire a DJ" on a call button hired nobody: the button only records the pick (owner, 12/19/2026).
describe('a hire is a pick, not the act', () => {
  test.each([
    ['Hire a DJ', 'Go with a DJ'],
    ['Hire a DJ (two hours)', 'Go with a DJ (two hours)'],
  ])('%s', (opt, label) => expect(goWithLabel(opt)).toBe(label));
});
describe('a statement is the answer, quoted', () => {
  test.each([
    ['No, guests self-manage', 'Go with “No, guests self-manage”'],
    ['Not sure yet', 'Go with “Not sure yet”'],
    ['Everyone pays their own way', 'Go with “Everyone pays their own way”'],
    ['Yes, we are flying', 'Go with “Yes, we are flying”'],
    ['Host / family cooks', 'Go with “Host / family cooks”'],
  ])('%s', (opt, label) => expect(goWithLabel(opt)).toBe(label));
});
describe('a noun phrase keeps the old form, and a name keeps its capitals', () => {
  test.each([
    ['Potluck', 'Go with potluck'],
    ['Open bar (full)', 'Go with open bar (full)'],
    ['Super Bowl', 'Go with Super Bowl'],
    ['Daytona 500', 'Go with Daytona 500'],
    ['A 21st birthday', 'Go with a 21st birthday'],
    ['Cash/limited bar', 'Go with cash/limited bar'],
    ['Dry / family-friendly', 'Go with dry'],
    ['Our pick', 'Go with our pick'],
    ['Designated grill master (uncle / family pitmaster)', 'Go with designated grill master'],
  ])('%s', (opt, label) => expect(goWithLabel(opt)).toBe(label));
});
describe('one that will not fit a phone line is our pick, never a cut sentence', () => {
  test('long statements and phrases', () => {
    expect(goWithLabel('Host cooks the turkey and core dishes, guests bring sides and dessert')).toBe('Go with our pick');
    expect(goWithLabel('Signature cocktail + batched punch + beer/wine + water')).toBe('Go with our pick');
    expect(goWithLabel('')).toBe('Go with our pick');
    expect(goWithLabel('We have already agreed on a budget')).toBe('Go with our pick');
  });
  test('a gloss after a dash goes first', () => {
    expect(goWithLabel('Buffet — fill a plate, sit where there is room')).toBe('Go with buffet');
  });
});

describe('every option of every decision', () => {
  const opts = [];
  const add = (o, from) => { const t = typeof o === 'string' ? o : o && (o.label || o.value); if (t) opts.push([t, from]); };
  for (const pb of ALL_PLAYBOOKS) for (const d of pb.decisions || []) for (const o of d.options || []) add(o, `${pb.type}:${d.id}`);
  // the destination toolkit's calls, as a destination plan gets them
  const trip = { isDestination: true, guestsStayOvernight: true, date: '2027-06-10', endDate: '2027-06-14', kidsCount: 2 };
  for (const pb of ALL_PLAYBOOKS) for (const d of destinationDecisionsFor(trip, pb) || []) for (const o of d.options || []) add(o, `dest:${pb.type}:${d.id}`);
  test('the corpus is read (not an empty pass)', () => { expect(opts.length).toBeGreaterThan(1000); expect(opts.some(([, f]) => f.startsWith('dest:'))).toBe(true); });
  test('fits one line, never opens a bracket or a quote, never "Go with <verb>"', () => {
    const bad = [];
    for (const [t, from] of opts) {
      const l = goWithLabel(t);
      const after = l.replace(/^Go with /, '');
      const verbAfterGoWith = /^Go with (?:add|ask|assign|buy|decide|hire|invite|keep|make|order|propose|reserve|save|skip|source|tell|thank|have)(?![-\w/])/i.test(l);
      const open = (l.match(/\(/g) || []).length !== (l.match(/\)/g) || []).length;
      if (l.length > CALL_LABEL_MAX || verbAfterGoWith || open || after !== after.trim() || /Go with Go with|“[^”]*$/.test(l) || /\s{2}/.test(l)) bad.push([from, t, l]);
    }
    expect(bad).toEqual([]);
  });
  test('a verb phrase is never prefixed, and no label is shouting', () => {
    for (const [t] of opts) expect(goWithLabel(t)).not.toMatch(/\b[A-Z]{5,}\b/);
  });
});
