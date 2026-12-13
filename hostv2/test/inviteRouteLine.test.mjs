// GI4: "To 9 guests · 6 by email, 2 by text, 1 to reach" on the invite step (?neu=1). Pure count from the list; not rendered here (the hero
// only shows the invite after the plan's earlier questions are settled, which needs a plan fixture still to build). Not red-proofed.
import { describe, it, expect } from 'vitest';
import { routeLine } from '../src/NeuInviteStep.jsx';

const g = (n, x = {}) => ({ id: 'g' + n, name: 'G' + n, ...x });
describe('the invite step says how it goes out', () => {
  it('counts email, text and the ones to reach', () => {
    const guests = [g(1, { email: 'a@example.com' }), g(2, { email: 'b@example.com' }), g(3, { phone: '555-010-0103' }), g(4), g(5, { email: 'a@example.com', phone: '555-010-0105' })];
    expect(routeLine({ guests })).toBe('To 5 guests · 3 by email, 1 by text, 1 to reach');
  });
  it('says one guest, leaves out zero groups, skips declined and already-invited', () => {
    expect(routeLine({ guests: [g(1, { email: 'a@example.com' })] })).toBe('To 1 guest · 1 by email');
    expect(routeLine({ guests: [g(1, { rsvp: 'No', email: 'a@example.com' }), g(2, { email: 'b@example.com', invitedAt: '2026-12-01T00:00:00Z' })] })).toBe('');
  });
});
