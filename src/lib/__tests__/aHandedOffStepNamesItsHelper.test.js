// A HANDED-OFF STEP NAMES ITS HELPER (owner, 11/29/2026: the calendar renders
// approved, gap 15). Helpers' jobs existed but every calendar step read as
// hers. calendarItems now names who has it, from the one reader of helpers'
// jobs (helperResponsibility.deriveHelperResponsibilities: it resolves a typed
// name to the guest's current name and skips retired steps). Made-up plan.
import { calendarItems } from '../planCalendar';

const NOW = new Date(2026, 10, 29, 12);
const EV = {
  id: 'cust-helper', name: 'Pie night', date: '2026-12-17', hostName: 'Casey Rivera', budget: [], vendors: [],
  guests: [{ id: 'g1', name: 'Dana Ruiz' }],
  timeline: [
    { id: 'a', task: 'Pick up the folding chairs', leadDays: -18, owner: 'dana ruiz' },   // a guest: her saved name
    { id: 'b', task: 'Order the pies', leadDays: -18, owner: 'Casey Rivera' },          // the host: hers
    { id: 'c', task: 'Iron the tablecloth', leadDays: -18 },                              // no owner: hers
  ],
};

test('a helper\'s step carries the helper\'s name; hers carry none', () => {
  const by = Object.fromEntries(calendarItems(EV, NOW).items.filter((x) => x.kind === 'task').map((x) => [x.label, x.who || null]));
  expect(by).toEqual({ 'Pick up the folding chairs': 'Dana Ruiz', 'Order the pies': null, 'Iron the tablecloth': null });
});
