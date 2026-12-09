// What a co-host may change (concept C14, owner 12/8/2026). The client's copy of
// migration 041's three prints: a co-host is told before an edit the host keeps.
import { cohostRefusal, moneyPrint, ownersPrint, runOfShowPrint, rolesFromRow, NEW_COHOST_ROLES, refusedRoleFromError } from '../cohostRoles';

const plan = {
  name: 'Cookout', totalBudget: 800,
  vendors: [{ id: 'v1', name: 'Party Rentals', cost: 320, depositPaid: false, phone: '555' }],
  ros: [{ time: '15:00', segment: 'Doors' }],
  timeline: [{ id: 't1', task: 'Shop the list', owner: '' }, { id: 't2', task: 'Fire the pit', owner: 'Jordan' }],
};
const keeps = { money: false, message: true, runOfShow: true, handOff: false };

test('a new co-host gets the concept defaults', () => {
  expect(NEW_COHOST_ROLES).toEqual(keeps);
  expect(rolesFromRow({})).toEqual(keeps);
  expect(rolesFromRow({ can_money: true, can_message: false, can_run_of_show: true, can_hand_off: true })).toEqual({ money: true, message: false, runOfShow: true, handOff: true });
});

test('money, a hand-off and the run of show are refused when the host keeps them', () => {
  expect(cohostRefusal(plan, { ...plan, totalBudget: 500 }, keeps).key).toBe('money');
  expect(cohostRefusal(plan, { ...plan, vendors: [{ ...plan.vendors[0], depositPaid: true }] }, keeps).key).toBe('money');
  expect(cohostRefusal(plan, { ...plan, timeline: [{ ...plan.timeline[0], owner: 'Rae' }, plan.timeline[1]] }, keeps).key).toBe('handOff');
  expect(cohostRefusal(plan, { ...plan, ros: [] }, { ...keeps, runOfShow: false }).key).toBe('runOfShow');
});

test('everything else is allowed — a vendor’s phone, a step’s words, the name', () => {
  expect(cohostRefusal(plan, { ...plan, name: 'Cookout!' }, keeps)).toBeNull();
  expect(cohostRefusal(plan, { ...plan, vendors: [{ ...plan.vendors[0], phone: '556' }] }, keeps)).toBeNull();
  expect(cohostRefusal(plan, { ...plan, timeline: [{ ...plan.timeline[0], task: 'Shop today' }, plan.timeline[1]] }, keeps)).toBeNull();
  expect(cohostRefusal(plan, { ...plan, ros: [] }, keeps)).toBeNull();
});

test('the line says who keeps it, in plain words', () => {
  expect(cohostRefusal(plan, { ...plan, totalBudget: 1 }, keeps).line).toMatch(/^The host keeps “mark money as paid”/);
});

test('no roles (the host, or 041 not live) refuses nothing', () => {
  expect(cohostRefusal(plan, { ...plan, totalBudget: 1 }, null)).toBeNull();
});

test('the prints ignore what they do not guard', () => {
  expect(moneyPrint(plan)).toBe(moneyPrint({ ...plan, name: 'x', ros: [] }));
  expect(ownersPrint(plan)).toBe(ownersPrint({ ...plan, timeline: plan.timeline.map((r) => ({ ...r, task: 'x' })) }));
  expect(runOfShowPrint(plan)).toBe(runOfShowPrint({ ...plan, totalBudget: 1 }));
});

test('the database’s refusal reads back to a role', () => {
  expect(refusedRoleFromError('cohost_not_allowed:money')).toBe('money');
  expect(refusedRoleFromError('ERROR: cohost_not_allowed:run_of_show')).toBe('runOfShow');
  expect(refusedRoleFromError('cohost_not_allowed:hand_off')).toBe('handOff');
  expect(refusedRoleFromError('event_studio_locked')).toBeNull();
});
