// "The space" and its rows were drawn twice on the flat venue page (seen in the batch 5 review pictures, on the base too).
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';
import PartsKitV2 from '../src/PartsKitV2.jsx';

const plan = (venue, more = {}) => ({
  id: 'e', type: 'Birthday', name: 'Birthday', guestCount: 20, guestCountSource: 'host', guestMode: 'count', date: '2027-06-12',
  foodChoices: {}, guests: [], vendors: [], tasks: [], venue, venueKind: venue === 'Home' ? 'home' : 'venue', venueCity: 'Denver', venueState: 'CO', venueConfirmed: true, ...more,
});

describe('the venue page says the space once', () => {
  it.each([['a restaurant', plan('Coyote Grill')], ['a park', plan('Cheesman Park', { venuePublic: true })], ['home', plan('Home')]])('%s', (_what, event) => {
    const html = renderToStaticMarkup(h(PartsKitV2, { event, page: 'venue', onBack: () => {}, save: () => {}, actions: {} }));
    expect(html.match(/>The space<\/h2>/g)).toHaveLength(1);
  });
});
