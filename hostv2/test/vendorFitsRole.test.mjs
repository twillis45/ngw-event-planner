import { describe, test, expect } from 'vitest';
import { vendorFitsRole, buildVendorPlan } from '@app/lib/vendorPlan';
import { vendorsPathState } from '@app/lib/partPaths';

describe('vendorFitsRole: the one role mapping (owner 12/10, HR workflow; Buttercream)', () => {
  test('keyword families still match; different families still do not', () => {
    expect(vendorFitsRole('Catering', 'Caterer / BBQ pitmaster')).toBe(true);
    expect(vendorFitsRole('Photography', 'Catering')).toBe(false);
  });
  test('"Cake" sits under "Cake / bakery" (both read other, share the word "cake")', () => {
    expect(vendorFitsRole('Cake', 'Cake / bakery')).toBe(true);
    expect(vendorFitsRole('Cake', 'Cleaning')).toBe(false);
    expect(vendorFitsRole('', 'Cake / bakery')).toBe(false);
  });
  test('the birthday sample\'s Buttercream & Co. is on its Cake / bakery role', () => {
    const ev = { id: 'e', type: 'Birthday', date: '2027-03-01', vendors: [{ id: 'v1', name: 'Buttercream & Co.', category: 'Cake' }] };
    const row = buildVendorPlan(ev).categories.find((c) => /cake/i.test(c.category));
    expect(row && row.vendorId).toBe('v1');
  });
});

describe('vendorsPathState.diyRoles', () => {
  test('a role with no one on it and the DIY flag is listed; a role with a vendor is not', () => {
    const ev = { id: 'e', type: 'Birthday', date: '2027-03-01', vendors: [{ id: 'v1', name: 'Buttercream & Co.', category: 'Cake' }] };
    const roles = buildVendorPlan(ev).categories.map((c) => c.category);
    const open = roles.find((c) => !/cake/i.test(c));
    const s = vendorsPathState({ ...ev, vendorDiy: { [open]: true, 'Cake / bakery': true } });
    expect(s.diyRoles).toEqual([open]);
  });
});
