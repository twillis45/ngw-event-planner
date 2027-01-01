// A CALL WITH NO OPTIONS NEVER SHOWS ANOTHER CALL'S ANSWER (owner, 1/1/2027: "yes, open the menu with a lock button"). "Lock the menu" has no
// options, so Calls fell back to the food editor, which asks the help call: "Chosen already: Fully DIY" stood under "Lock the menu", and nothing
// saved the menu, so the step never cleared. Swept over every playbook (borrowed types too) and both shapes of the ask (board row, Next step).
import { ALL_PLAYBOOKS, BORROWED_TYPES, getPlaybook, playbookDecisionBoard, decisionTitle } from '../playbooks';
import { editorKindFor, landingFor, menuCallOf } from '../heroEditor';
import { targetFor } from '../stepTarget';
import { duplicateEvent } from '../duplicateEvent';

const base = (type) => ({ id: 'ev', type, date: '2027-01-10', createdAt: '2026-10-01', guestMode: 'count', guestEstimate: 12, guests: [], vendors: [], foodChoices: {} });
const rows = (board) => [...(board.open || []), ...(board.deferred || []), ...(board.locked || [])];
const optionless = [...ALL_PLAYBOOKS.map((p) => p.type), ...BORROWED_TYPES].flatMap((type) => ((getPlaybook(type) || {}).decisions || [])
  .filter((d) => !(d.options || []).length).map((d) => ({ type, d })));

test('the sweep reaches the option-less calls', () => {
  expect(optionless.length).toBeGreaterThan(0);
  expect(optionless.some((x) => x.type === 'Dinner Party' && x.d.id === 'menu')).toBe(true);
});

test.each(optionless.map((x) => [x.type, x.d.id, x]))('%s / %s opens no food editor', (_t, _i, { type, d }) => {
  const ev = base(type);
  const row = rows(playbookDecisionBoard(ev)).find((r) => r.id === d.id);
  if (!row) return;
  expect(editorKindFor(row, ev)).not.toBe('food');
  expect(editorKindFor({ id: `decision:${d.id}`, domain: 'food', route: row.route }, ev)).not.toBe('food');
});

// EVERY NEXT-STEP KEY FOR ONE: the key opens Calls on that call (stepTarget `call:<id>`, and the engine's raise, are the same route). A call
// the food plan answers lands on the menu instead, where it can be finished.
test.each(optionless.map((x) => [x.type, x.d.id, x]))('%s / %s: its key lands where it is answered', (_t, _i, { type, d }) => {
  const ev = base(type);
  const row = rows(playbookDecisionBoard(ev)).find((r) => r.id === d.id);
  const to = landingFor(targetFor(`call:${d.id}`, ev).route, ev);
  if (row && row.route && row.route.focusField === 'food-plan') expect(to).toEqual({ kind: 'menu-lock', focus: null });
  else expect(to).toEqual({ kind: 'decisions', focus: d.id });
});

test('every menu call can be locked, reopened, and says its authored words', () => {
  const calls = optionless.filter((x) => menuCallOf(base(x.type))?.id === x.d.id);
  expect(calls.length).toBeGreaterThan(0);
  for (const { type, d } of calls) {
    const ids = (ev) => (playbookDecisionBoard(ev).locked || []).map((r) => r.id);
    expect(ids(base(type))).not.toContain(d.id);
    expect(ids({ ...base(type), menuLocked: true })).toContain(d.id);
    expect(ids({ ...base(type), menuLocked: false })).not.toContain(d.id);
    expect(decisionTitle(d.label)).toMatch(/^Lock /);
  }
});

// A copy is a new occasion: this one's menu lock does not come with it.
test('a copied plan asks for its menu again', () => {
  expect(duplicateEvent({ ...base('Dinner Party'), menuLocked: true }, { id: 'copy' }).menuLocked).toBeUndefined();
});
