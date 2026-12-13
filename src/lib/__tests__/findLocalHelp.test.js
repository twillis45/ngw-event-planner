import { vendorSearchUrl } from '../doItForMe';

describe('Find local help near you: a real maps search, nothing made up', () => {
  test('a role near the event place opens a maps search for that role', () => {
    expect(vendorSearchUrl('Catering / food', 'Fort Washington, MD'))
      .toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Catering near Fort Washington, MD'));
  });
  test('the examples in parentheses are not searched', () => {
    expect(decodeURIComponent(vendorSearchUrl('DJ (or a playlist)', 'Austin, TX'))).toContain('DJ near Austin, TX');
  });
  test('no place to search near, no link', () => {
    expect(vendorSearchUrl('Photographer', '')).toBeNull();
    expect(vendorSearchUrl('', 'Austin, TX')).toBeNull();
  });
});
