// Wave 3 batch 6: J5, 4.11, 4.13, J1, W23, 3.s4, 4.J1. Words approved by the owner 12/31/2026 (owner/wave3/WORDING.md Part 3).
import * as pb from '../playbooks';
import { adultsOnlyConflict, ageGroupsOver, ageGroupEdit } from '../guestAnswers';
import { seasonShown } from '../season';
import { buildVendorPlan } from '../vendorPlan';

const ev = (type, more = {}) => ({ id: 'e', type, date: '2027-06-12', guestCount: 20, guestMode: 'count', foodChoices: {}, guests: [], vendors: [], ...more });
const steps = (e) => pb.playbookChecklist(e, new Date('2027-01-01T12:00:00'));
const has = (e, re) => steps(e).filter((r) => re.test(r.task));

test('J5: every kind that serves food asks about allergies once, two weeks or more before', () => {
  const bad = pb.ALL_PLAYBOOKS.filter((p) => p.tasks && p.tasks.length && (p.purchases || []).some((x) => x.category === 'food'))
    .filter((p) => !has(ev(p.type), /allerg/i).length).map((p) => p.type);
  expect(bad).toEqual([]);
  expect(has(ev('Dinner Party'), /^Ask about food allergies\./)[0].leadDays).toBeLessThanOrEqual(-7);
});

test('4.11: kids counted adds food, activity and watch steps; adults only or none adds none', () => {
  const re = /^(Plan food the kids will eat|Set up something for the kids to do|Name an adult to watch the kids)/;
  expect(has(ev('Dinner Party', { kidsCount: 8 }), re)).toHaveLength(3);
  expect(has(ev('Dinner Party', { kidsCount: 8 }), /8 kids are on your count/)).toHaveLength(1);
  expect(has(ev('Dinner Party', { kidsCount: 8, kidsPolicy: 'adults_only' }), re)).toEqual([]);
  expect(has(ev('Dinner Party'), re)).toEqual([]);
});

test('4.13: a January park plan in Minnesota gets cold steps and no heat; Miami gets none', () => {
  const park = (state, date) => ev('The Cookout', { date, venueState: state, venueCity: 'X', venue: 'Lake Park', venueKind: 'park' });
  const mn = park('MN', '2027-01-16');
  expect(has(mn, /^(Plan for the cold|Tell guests to dress warmly)/)).toHaveLength(2);
  expect(pb.playbookRisks(mn).items.map((r) => r.id)).toContain('r_shared_cold');
  expect(pb.playbookRisks(mn).items.map((r) => r.id)).not.toContain('r_shared_heat');
  expect(has(park('FL', '2027-01-16'), /cold|dress warmly/i)).toEqual([]);
  expect(seasonShown(park('ME', '2027-04-10'), 'warm')).toBe(false);
  expect(seasonShown(park('FL', '2027-04-10'), 'warm')).toBe(true);
});

test('J1: tables grow with the count, a big party asks the place, two people are told to pick', () => {
  const big = ev('The Cookout', { guestCount: 300, venue: 'Lake Park', venueKind: 'park' });
  expect(has(big, /^Ask Lake Park about security/)).toHaveLength(1);
  expect(has(big, /^Ask Lake Park if there are enough restrooms/)).toHaveLength(1);
  expect(has(ev('The Cookout'), /security|restrooms/i)).toEqual([]);
  const t = pb.playbookCapacity(ev('Get-Together', { guestCount: 180 })).items.find((i) => /^folding tables$/i.test(i.item));
  expect(t.qty).toBe(23);
  expect(has(ev('Get-Together', { guestCount: 180 }), /180 guests at 8 to a table is 23 tables/)).toHaveLength(1);
  const two = buildVendorPlan(ev('Wedding', { guestCount: 2 }));
  expect(two.pairNote).toMatch(/^For two/);
  expect(two.categories.filter((c) => c.required)).toEqual([]);
});

test('W23: every kind has something after; no returns without rentals; mourning and work get their own', () => {
  const after = (e) => steps(e).filter((r) => r.leadDays > 0);
  expect(pb.ALL_PLAYBOOKS.filter((p) => p.tasks && p.tasks.length && !after(ev(p.type)).length).map((p) => p.type)).toEqual([]);
  expect(has(ev('Dinner Party'), /^Return the rentals/)).toEqual([]);
  expect(has(ev('Board Meeting'), /^Thank the people who came|^Share the photos/)).toEqual([]);
  expect(has(ev('Repast'), /^Thank the people who came|^Share the photos/)).toEqual([]);
  expect(has(ev('Dinner Party', { vendors: [{ id: 'v', name: 'Rosa', category: 'Catering', status: 'booked', cost: 500, depositPaid: true, depositAmt: 300 }] }), /^Pay what is still owed\. Rosa: \$200\./)).toHaveLength(1);
});

test('3.s4: adults only with kids counted, or a child’s party, shows one warning; nothing changes by itself', () => {
  const e = ev('Dinner Party', { kidsPolicy: 'adults_only', kidsCount: 15 });
  const c = adultsOnlyConflict(e);
  expect(c.text).toBe('Your invite says adults only, but you counted 15 kids.');
  expect(c.fixes.map((f) => f.label)).toEqual(['Welcome kids', 'Take kids off the count']);
  expect(c.fixes[1].edit().patch).toMatchObject({ kidsCount: 0, guestCount: 5 });
  expect(adultsOnlyConflict(ev('Birthday', { kidsPolicy: 'adults_only', foodChoices: { age_band: 'A teen' } })).fixes).toHaveLength(1);
  expect(adultsOnlyConflict(ev('Dinner Party', { kidsPolicy: 'adults_only' }))).toBeNull();
});

test('4.J1: groups past the count are named; zero drops a group', () => {
  expect(ageGroupsOver(ev('Dinner Party', { ageGroups: { adults: 20, teens: 4 } }))).toBe('That’s 24, but you’re planning for 20. Change a group or the guest count.');
  expect(ageGroupsOver(ev('Dinner Party', { ageGroups: { adults: 20 } }))).toBe('');
  expect(ageGroupEdit(ev('Dinner Party', { ageGroups: { teens: 1 } }), 'teens', 0).patch.ageGroups).toEqual({});
});
