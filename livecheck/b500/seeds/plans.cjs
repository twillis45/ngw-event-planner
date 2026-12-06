// Seed plans (shapes copied from hostv2/e2e/theBudgetNumbersAgree.spec.mjs and theShoppingRowOpensInPlace.spec.mjs);
// fixed dates so BEFORE and AFTER read the same plan. Made-up people only.
const DATE = '2026-12-30';
const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const base = (id, extra) => ({ id, name: 'E2E_TEST_ Friendsgiving ' + id, type: 'Friendsgiving', date: DATE, startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, foodChoices: FC, hostName: 'Pat Example', ...extra });
const mid = base('e2e-test-b500-mid', { totalBudget: 600,
  vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }],
  foodGot: { p_turkey: true }, foodLocked: { p_turkey: 41.5 }, foodReal: { p_turkey: true }, foodPaidFrom: { p_turkey: 'receipt' },
  foodReceipts: [{ id: 'rc-b500', store: 'Butcher', at: '2026-12-05T13:28:04.876Z', total: 41.5, notForParty: 0, lineIds: ['p_turkey'] }] });
const over = base('e2e-test-b500-over', { totalBudget: 200 });
const fresh = base('e2e-test-b500-fresh', {});
const G = (i, rsvp, extra = {}) => ({ id: 'g' + i, name: ['Casey Test', 'Pat Example', 'Robin Test', 'Avery Test', 'Jordan Test', 'Sam Test', 'Lee Test', 'Dana Test'][i % 8] + (i >= 8 ? ' ' + i : ''), email: `g${i}.test@example.com`, rsvp, ...extra });
const listBase = (id, guests, extra) => base(id, { guestMode: 'list', guestEstimate: undefined, guestCountSource: undefined, guests, totalBudget: 500, ...extra });
// roster of 6, nobody has replied
const rosterSilent = listBase('e2e-test-b500-roster0', [0, 1, 2, 3, 4, 5].map((i) => G(i, '')));
// roster of 6: 3 Yes (one bringing 2 kids), 1 No, 2 silent
const rosterPartial = listBase('e2e-test-b500-roster1', [G(0, 'Yes', { kids: 2 }), G(1, 'Yes'), G(2, 'Yes'), G(3, 'No'), G(4, ''), G(5, '')]);
// roster of 6, everyone replied: 5 Yes (one bringing 2 kids) = 7 coming, 1 No
const rosterReplied = listBase('e2e-test-b500-roster2', [G(0, 'Yes', { kids: 2 }), G(1, 'Yes'), G(2, 'Yes'), G(3, 'No'), G(4, 'Yes'), G(5, 'Yes')]);
// host-set count 15 (same as base: guestMode count, guestCountSource host)
const hostCount = base('e2e-test-b500-host15', { totalBudget: 500 });
// Thanksgiving with turkey on the list, 12 yeses (theShoppingRowOpensInPlace seed)
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local', dietary: ['Pescatarian', 'Dairy-free'], drinks: 'Full bar — host buys beer, wine, and liquor' };
const turkey = { id: 'e2e-test-b500-turkey', name: 'E2E_TEST_ Our Thanksgiving', type: 'Thanksgiving Hosting', date: DATE, startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Bel Air, MD 21014', venueCity: '21014', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 600,
  guests: Array.from({ length: 12 }, (_, i) => G(i, 'Yes')), budget: [], vendors: [], timeline: [], createdAt: '2026-11-20', foodChoices: ALL_SET, hostName: 'Pat Example' };
module.exports = { mid, over, fresh, rosterSilent, rosterPartial, rosterReplied, hostCount, turkey };
