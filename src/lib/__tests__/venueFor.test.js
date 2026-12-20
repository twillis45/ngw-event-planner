// venueFor — the one venue reader (tokenization audit 2026-07-27). Locks the
// at-home carve-out, the CITY-LEAK gate riding inside, phantom-field refusal,
// and the maps-query preference order.

import { venueFor } from '../venueFor';

describe('venueFor', () => {
  test('named venue: set, display, maps', () => {
    const v = venueFor({ venue: 'VFW Post 3150', venueCity: 'Alexandria', venueState: 'VA' });
    expect(v.isSet).toBe(true);
    expect(v.isHome).toBe(false);
    // The state shows (owner report, iPad, 11/21/2026: "the state is not being picked up").
    expect(v.displayLine).toBe('VFW Post 3150 · Alexandria, VA');
    expect(v.mapsQuery).toBe('VFW Post 3150, Alexandria, VA');
  });

  test('at-home carve-out: city alone sets the venue', () => {
    const v = venueFor({ venueKind: 'home', venueCity: 'Decatur' });
    expect(v.isSet).toBe(true);
    expect(v.isHome).toBe(true);
    expect(v.displayLine).toBe('At home in Decatur');
  });

  test('named-venue event without a name is NOT set, even with a city', () => {
    expect(venueFor({ venueKind: 'venue', venueCity: 'Decatur' }).isSet).toBe(false);
  });

  test('CITY-LEAK gate: a polluted venueCity never escapes as a city', () => {
    const v = venueFor({ venue: 'VFW Post 3150', venueCity: 'VFW Post 3150 — Alexandria, VA' });
    expect(v.city).toBe('');
    expect(v.displayLine).toBe('VFW Post 3150');
  });

  test('address wins the maps query; home-ish names never map', () => {
    expect(venueFor({ venue: 'Backyard', venueAddress: '12 Elm St, Decatur, GA' }).mapsQuery)
      .toBe('12 Elm St, Decatur, GA');
    expect(venueFor({ venueKind: 'home', venue: 'Backyard', venueCity: 'Decatur', venueState: 'GA' }).mapsQuery)
      .toBe('Decatur, GA');
  });

  test('phantom event.address is refused; structured parts compose', () => {
    const v = venueFor({ address: '99 Ghost Rd', venueStreet: '12 Elm St', venueCity: 'Decatur', venueState: 'GA', venueZip: '30030' });
    expect(v.address).toBe('12 Elm St, Decatur, GA 30030');
  });

  test('host_event records no longer default to home — the kind is asked (12/20/2026)', () => {
    expect(venueFor({ recordKind: 'host_event' }).isHome).toBe(false);
    expect(venueFor({ recordKind: 'host_event' }).kindState).toBe('unanswered');
    expect(venueFor({}).isHome).toBe(false);
  });

  // ── THE ZIP THE HOST TYPED, WHEREVER IT LANDED ────────────────────────────
  // `setVenue` writes a bare ZIP into venueCity, because the city gate rejects
  // digits. Two consumers had each learned that quirk and carried their own
  // five-digit test against the raw field — one with a `venue-exempt:` note
  // admitting it. Published here instead, so neither has to know.
  describe('zip', () => {
    test('a bare ZIP typed as the location is found — and is NOT a city', () => {
      const v = venueFor({ venueCity: '21014' });
      expect(v.zip).toBe('21014');
      // The city gate still rejects it. Both are true and they are DIFFERENT
      // facts; publishing one must not quietly loosen the other.
      expect(v.city).toBe('');
    });

    test('an explicit venueZip wins', () => {
      expect(venueFor({ venueZip: '30030', venueCity: 'Decatur' }).zip).toBe('30030');
    });

    test('no ZIP is "" — never a city, never a guess', () => {
      expect(venueFor({ venueCity: 'Decatur', venueState: 'GA' }).zip).toBe('');
      expect(venueFor({}).zip).toBe('');
      // ZIP+4 and a 3-digit prefix are not ZIPs for this purpose: the store and
      // geocoder APIs both want exactly five digits, and half a ZIP sent as a
      // whole one comes back confident about the wrong place.
      expect(venueFor({ venueCity: '21014-1234' }).zip).toBe('');
      expect(venueFor({ venueZip: '210' }).zip).toBe('');
    });
  });
});
