// A supplies or rentals route lands on What to bring, not the shut Space sheet (owner 12/31/2026).
import { resolveRoute } from '../routeResolver';

test.each(['caprow-chairs', 'cap-hero-e1'])('%s asks for the list', (focusField) => {
  expect(resolveRoute({ tab: 'Planning', focusField })).toEqual({ kind: 'space', focus: 'bring' });
});
