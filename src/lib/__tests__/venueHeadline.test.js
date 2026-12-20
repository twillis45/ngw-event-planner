// The venue page's hero is the venue's NAME with ONE address under it (owner, 12/18/2026). venueHeadline splits what the
// host typed at display time; it never stores, migrates or invents. Made-up places.
import { venueFor, venueHeadline } from '../venueFor';

const head = (ev) => venueHeadline(venueFor(ev));

describe('venueHeadline: the name, and the one address under it', () => {
  it('splits one typed string at its street: name above, address below', () => {
    const h = head({ venue: 'Maple Hall Event Center, 18 Sample Lane, Anytown, MD 21000', venueKind: 'venue' });
    expect(h.name).toBe('Maple Hall Event Center');
    expect(h.address).toBe('18 Sample Lane, Anytown, MD 21000');
  });
  it('the stored address is the one link, and the name is cut where it starts', () => {
    const h = head({ venue: 'Maple Hall Event Center, 18 Sample Lane, Anytown, MD 21000', venueKind: 'venue', venueCity: 'Anytown', venueState: 'MD', venueZip: '21000', venueAddress: '18 Sample Lane, Anytown, MD 21000' });
    expect(h).toEqual({ name: 'Maple Hall Event Center', address: '18 Sample Lane, Anytown, MD 21000' });
  });
  it('a ZIP-less string keeps the town the reader lifted out of the name', () => {
    const h = head({ venue: 'Maple Hall Event Center, 18 Sample Lane, Anytown, MD', venueKind: 'venue' });
    expect(h).toEqual({ name: 'Maple Hall Event Center', address: '18 Sample Lane, Anytown, MD' });
  });
  it('a name with a stored street keeps its name whole and links the full address', () => {
    const h = head({ venue: 'Maple Hall Event Center', venueKind: 'venue', venueAddress: '18 Sample Lane', venueCity: 'Anytown', venueState: 'MD' });
    expect(h).toEqual({ name: 'Maple Hall Event Center', address: '18 Sample Lane, Anytown, MD' });
  });
  it('an address-only venue has no separable name: nothing is invented, the address is the headline, no second copy', () => {
    for (const venue of ['18 Sample Lane, Anytown, MD 21000', '18 Sample Lane']) {
      const h = head({ venue, venueKind: 'venue' });
      expect(h.name).toBe(venue);
      expect(h.address).toBe('');
    }
  });
  it('a name with no street stays whole: the pieces of a name are not an address', () => {
    expect(head({ venue: 'The Lodge, Room 2', venueKind: 'venue' })).toEqual({ name: 'The Lodge, Room 2', address: '' });
    expect(head({ venue: 'VFW Post 3150', venueKind: 'venue' })).toEqual({ name: 'VFW Post 3150', address: '' });
  });
  it('a home reads as it did: its name and its one address', () => {
    const h = head({ venue: 'Our place', venueKind: 'home', venueCity: 'Anytown', venueState: 'MD', venueAddress: '12 Elm St, Anytown, MD' });
    expect(h).toEqual({ name: 'Our place', address: '12 Elm St, Anytown, MD' });
  });
  it('an empty venue is empty', () => {
    expect(head({ venue: '', venueKind: 'venue' })).toEqual({ name: '', address: '' });
  });
  it('a town alone is no address', () => {
    expect(head({ venue: 'Maple Hall Event Center', venueKind: 'venue', venueCity: 'Anytown', venueState: 'MD' }).address).toBe('');
  });
});
