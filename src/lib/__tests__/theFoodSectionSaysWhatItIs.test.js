// THE FOOD SECTION SAYS WHAT IT IS (owner, 11/29/2026). A host who ran the app
// live found "The spread & shopping" confusing: "spread" is a word for the food
// on the table, but not one every host uses. The section is "Food & drinks",
// and its line says what's inside. Search still finds it by the old word (the
// Jump-to entry, HostShellV2), so a returning host isn't lost.
import { sectionGroups } from '../sectionDirectory';

test('the food door is "Food & drinks", with what is inside it', () => {
  const rows = sectionGroups({ event: { type: 'Thanksgiving' } }).flatMap((g) => g.rows);
  const food = rows.find((r) => r.k === 'food');
  expect(food).toEqual({ k: 'food', label: 'Food & drinks', sub: 'Menu, shopping and who brings what' });
  expect(rows.some((r) => /spread/i.test(r.label + ' ' + (r.sub || '')))).toBe(false);
});
